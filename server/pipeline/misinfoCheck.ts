import { ThinkingLevel } from '@google/genai';
import type { FactCheckSource, MisinformationReport } from '../../src/types/scamshield.ts';
import { GEMINI_MODEL, getGeminiClient } from '../lib/geminiClient.ts';

const MANIPULATION_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  {
    pattern: /\b(?:share\s+before\s+(?:it\s+is\s+)?deleted|forward\s+to\s+all|media\s+won'?t\s+show\s+this|they\s+don'?t\s+want\s+you\s+to\s+know)\b/i,
    label: 'Uses "share before deleted" or conspiracy framing to discourage checking.',
  },
  {
    pattern: /\b(?:forwarded\s+(?:many\s+times|as\s+received)|viral\s+(?:post|video|message)|breaking\s*news)\b/i,
    label: 'Anonymous viral forward with no verifiable original reporter or date.',
  },
  {
    pattern: /\b(?:100%\s+(?:cure|effective|proven)|miracle\s+cure|doctors\s+hate|overnight\s+cure)\b/i,
    label: 'Makes an extreme medical or miracle claim without clinical evidence.',
  },
  {
    pattern: /(?:ज्यादा\s+से\s+ज्यादा\s+शेयर|डिलीट\s+होने\s+से\s+पहले|चमत्कारी\s+इलाज|सरकार\s+दे\s+रही\s+है\s+मुफ्त)/i,
    label: 'Contains viral forwarding pressure or unverified miracle/free-benefit claims.',
  },
];

/**
 * Step D: Detects news/claim-style content and uses Gemini with Google Search
 * grounding (low-thinking, timeout-guarded) to cross-check factual claims.
 */
export async function checkMisinformation(
  redactedText: string,
  candidateClaims: string[],
  pageTitle?: string | null
): Promise<MisinformationReport | null> {
  const manipulationSignals = MANIPULATION_PATTERNS.filter((p) =>
    p.pattern.test(redactedText)
  ).map((p) => p.label);

  const looksLikeNewsOrClaim =
    candidateClaims.length > 0 ||
    manipulationSignals.length > 0 ||
    /\b(breaking|who|unesco|ministry|govt|government|subsidy|scheme|yojana|cure|vaccine|ban|banned|free\s+(?:laptop|phone|money|recharge)|declared|official|news|सरकार|योजना|मुफ्त|वायरल)\b/i.test(
      redactedText
    );

  if (!looksLikeNewsOrClaim) {
    return null;
  }

  try {
    const ai = getGeminiClient();
    const claimsContext =
      candidateClaims.length > 0
        ? candidateClaims.join('\n- ')
        : redactedText.slice(0, 500);

    const prompt = [
      'Fact-check the claim below briefly (2-3 simple sentences) using Google Search grounding.',
      'Rely ONLY on trusted news, official govt portals, or fact-checkers. If unclear, say UNVERIFIED.',
      pageTitle ? `Linked page title: ${pageTitle}` : '',
      `Claim:\n- ${claimsContext}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const response = await Promise.race([
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          tools: [{ googleSearch: {} }],
        },
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Fact-check timeout')), 3500)
      ),
    ]);

    const rawChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sources: FactCheckSource[] = [];
    const seenUris = new Set<string>();

    for (const chunk of rawChunks) {
      const web = chunk.web;
      if (web?.uri && !seenUris.has(web.uri)) {
        seenUris.add(web.uri);
        sources.push({
          title: web.title || web.uri,
          uri: web.uri,
        });
      }
      if (sources.length >= 4) break;
    }

    return {
      hasFactualClaims: true,
      claimsChecked:
        candidateClaims.length > 0
          ? candidateClaims
          : [redactedText.slice(0, 180).trim()],
      assessment: (response.text ?? 'Claim could not be verified from search results.').trim(),
      manipulationSignals,
      sources,
    };
  } catch {
    return {
      hasFactualClaims: true,
      claimsChecked: candidateClaims,
      assessment:
        'Live fact-check search took too long or was unavailable; treat unverified viral claims with caution.',
      manipulationSignals,
      sources: [],
    };
  }
}
