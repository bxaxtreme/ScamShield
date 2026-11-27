import type {
  BoundingBox,
  ExtractedEntities,
  LanguagePreference,
  ScamShieldAnalysis,
  SupportedLanguage,
  UrlReport,
} from '../../src/types/scamshield.ts';
import { GEMINI_MODEL, getGeminiClient } from '../lib/geminiClient.ts';
import { extractEntitiesFromText, extractFromScreenshot } from './extractors.ts';
import { checkMisinformation } from './misinfoCheck.ts';
import { buildScamShieldSystemPrompt, SCAMSHIELD_RESPONSE_SCHEMA } from './prompts.ts';
import { detectLanguage, redactSensitivePii } from './redaction.ts';
import { runRuleSignals } from './rules.ts';
import { analyzeUrlSafely } from './urlAnalyzer.ts';

export interface AnalyzeRequestInput {
  text?: string;
  url?: string;
  imageBase64?: string;
  imageMimeType?: string;
  language?: LanguagePreference;
  redactPii?: boolean;
}

const DISCLAIMERS: Record<SupportedLanguage, string> = {
  en: 'This is guidance, not legal or financial advice.',
  hi: 'यह केवल सुरक्षा मार्गदर्शन है, कानूनी या वित्तीय सलाह नहीं है।',
};

export async function runScamShieldPipeline(
  input: AnalyzeRequestInput
): Promise<ScamShieldAnalysis> {
  const startTime = Date.now();
  const redactPii = input.redactPii !== false;

  let combinedText = (input.text ?? '').trim();
  let boundingBoxes: BoundingBox[] = [];
  let visionSenders: string[] = [];
  let visionLogos: string[] = [];
  let visionUrls: string[] = [];
  let visionPhones: string[] = [];

  // Step A1: Screenshot OCR + Vision bounding boxes (if screenshot provided)
  if (input.imageBase64 && input.imageMimeType) {
    const vision = await extractFromScreenshot(input.imageBase64, input.imageMimeType);
    boundingBoxes = vision.boundingBoxes;
    visionSenders = vision.senderNames;
    visionLogos = vision.logosDetected;
    visionUrls = vision.urlsFound;
    visionPhones = vision.phonesFound;

    if (vision.extractedText) {
      combinedText = combinedText
        ? `${combinedText}\n\n[Extracted from screenshot]\n${vision.extractedText}`
        : vision.extractedText;
    }
  }

  // Include explicit pasted URL into analysis context
  const explicitUrl = (input.url ?? '').trim();
  if (explicitUrl && !combinedText.includes(explicitUrl)) {
    combinedText = combinedText ? `${combinedText}\n${explicitUrl}` : explicitUrl;
  }

  if (!combinedText && !explicitUrl) {
    throw new Error('Please provide a message, a link, or a readable screenshot to analyze.');
  }

  // Language detection & target response language
  const detectedLanguage = detectLanguage(combinedText);
  const responseLanguage: SupportedLanguage =
    input.language === 'en' || input.language === 'hi'
      ? input.language
      : detectedLanguage;

  // Step A2: Deterministic entity extraction
  const entities: ExtractedEntities = extractEntitiesFromText(combinedText);
  if (explicitUrl) {
    const normalizedExplicit = /^https?:\/\//i.test(explicitUrl)
      ? explicitUrl
      : `https://${explicitUrl}`;
    if (!entities.urls.includes(normalizedExplicit)) {
      entities.urls.unshift(normalizedExplicit);
    }
  }
  for (const vu of visionUrls) {
    const norm = /^https?:\/\//i.test(vu) ? vu : `https://${vu}`;
    if (!entities.urls.includes(norm)) entities.urls.push(norm);
  }
  for (const vp of visionPhones) {
    if (!entities.phones.includes(vp)) entities.phones.push(vp);
  }
  entities.senderNames = visionSenders;
  entities.logosDetected = visionLogos;
  entities.urls = entities.urls.slice(0, 5);

  // Step B: Fast deterministic rule signals
  const ruleSignals = runRuleSignals(combinedText, entities);

  // Redact personal PII before sending content to external LLM/Search services
  const { redactedText, redactionCount } = redactPii
    ? redactSensitivePii(combinedText)
    : { redactedText: combinedText, redactionCount: 0 };

  // Step C (URL analysis) & Step D (Misinformation check) run in parallel
  const urlPromises = entities.urls.slice(0, 3).map((u) => analyzeUrlSafely(u));
  const [urlSettled, misinfoSettled] = await Promise.all([
    Promise.allSettled(urlPromises),
    checkMisinformation(redactedText, entities.factualClaims).catch(() => null),
  ]);

  const urlReports: UrlReport[] = urlSettled
    .filter((r): r is PromiseFulfilledResult<UrlReport> => r.status === 'fulfilled')
    .map((r) => r.value);

  // Step E: Structured LLM Reasoning
  const ai = getGeminiClient();
  const evidencePacket = {
    submitted_text_for_analysis: redactedText.slice(0, 5000),
    extracted_entities: {
      urls: entities.urls,
      money_amounts: entities.moneyAmounts,
      deadlines: entities.deadlines,
      sender_names: entities.senderNames,
      logos_detected: entities.logosDetected,
      phone_count_detected: entities.phones.length,
      email_domains: entities.emails.map((e) => e.split('@')[1]).filter(Boolean),
    },
    rule_based_signals_step_b: ruleSignals.map((s) => ({
      category: s.category,
      title: s.title,
      matched_text: s.matchedText,
      explanation: s.description,
    })),
    url_analysis_step_c: urlReports,
    misinformation_check_step_d: misinfoSettled,
  };

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: `Analyze the following evidence packet and return STRICT JSON:\n\n${JSON.stringify(
      evidencePacket,
      null,
      2
    )}`,
    config: {
      systemInstruction: buildScamShieldSystemPrompt(responseLanguage),
      responseMimeType: 'application/json',
      responseSchema: SCAMSHIELD_RESPONSE_SCHEMA,
    },
  });

  const rawJson = (response.text ?? '').trim();
  if (!rawJson) {
    throw new Error('The analysis service returned an empty response. Please try again.');
  }

  const llmOutput = JSON.parse(rawJson) as {
    verdict: ScamShieldAnalysis['verdict'];
    risk_score: number;
    confidence: ScamShieldAnalysis['confidence'];
    summary: string;
    red_flags: ScamShieldAnalysis['red_flags'];
    safe_signals: string[];
    what_to_do: string[];
    what_not_to_do: string[];
    report_to: string[];
    uncertainties: string[];
  };

  const clampedScore = Math.max(0, Math.min(100, Math.round(Number(llmOutput.risk_score) || 0)));

  return {
    verdict: llmOutput.verdict,
    risk_score: clampedScore,
    confidence: llmOutput.confidence,
    summary: llmOutput.summary,
    red_flags: Array.isArray(llmOutput.red_flags) ? llmOutput.red_flags : [],
    safe_signals: Array.isArray(llmOutput.safe_signals) ? llmOutput.safe_signals : [],
    what_to_do: Array.isArray(llmOutput.what_to_do) ? llmOutput.what_to_do : [],
    what_not_to_do: Array.isArray(llmOutput.what_not_to_do) ? llmOutput.what_not_to_do : [],
    report_to: Array.isArray(llmOutput.report_to) ? llmOutput.report_to : [],
    uncertainties: Array.isArray(llmOutput.uncertainties) ? llmOutput.uncertainties : [],
    detectedLanguage,
    responseLanguage,
    extractedText: combinedText,
    entities,
    ruleSignals,
    urlReports,
    misinformationReport: misinfoSettled,
    boundingBoxes,
    piiRedactedCount: redactionCount,
    processingTimeMs: Date.now() - startTime,
    disclaimer: DISCLAIMERS[responseLanguage],
  };
}
