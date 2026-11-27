import { ThinkingLevel, Type } from '@google/genai';
import type { BoundingBox, ExtractedEntities } from '../../src/types/scamshield.ts';
import { GEMINI_MODEL, getGeminiClient } from '../lib/geminiClient.ts';

const URL_REGEX =
  /\b(?:https?:\/\/|www\.)[^\s<>"'`)\]]+/gi;
const BARE_DOMAIN_REGEX =
  /\b(?:[a-z0-9-]+\.)+(?:com|in|org|net|co\.in|xyz|top|click|info|club|tk|gq|zip|vip|icu|gov\.in|edu|io|ly|me|cc)\b(?:\/[^\s<>"'`)\]]*)?/gi;
const PHONE_REGEX =
  /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}\b/g;
const EMAIL_REGEX =
  /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;
const MONEY_REGEX =
  /(?:₹|\$|€|£|Rs\.?|INR|USD)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?(?:lakh|lakhs|crore|crores|k|million))?|\b\d[\d,]*(?:\.\d{1,2})?\s?(?:rupees|rs|inr|dollars|usd|lakh|crore)\b/gi;
const DEADLINE_REGEX =
  /\b(?:within\s+\d+\s+(?:minutes?|hours?|hrs?|days?)|today\s+only|last\s+chance|immediately|urgent|expires?\s+(?:today|tonight|soon|in\s+\d+)|before\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?|24\s*hours?|48\s*hours?|अंतिम\s+अवसर|तुरंत|आज\s+ही|\d+\s+घंटे)\b/gi;

export function extractEntitiesFromText(text: string): ExtractedEntities {
  const urlSet = new Set<string>();
  for (const m of text.match(URL_REGEX) ?? []) {
    const cleaned = m.replace(/[.,;!?]+$/, '');
    urlSet.add(cleaned.startsWith('http') ? cleaned : `https://${cleaned}`);
  }
  for (const m of text.match(BARE_DOMAIN_REGEX) ?? []) {
    const cleaned = m.replace(/[.,;!?]+$/, '');
    // Skip if already matched as email domain or inside full URL
    const alreadyInEmail = new RegExp(`@${cleaned.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(text);
    const alreadyInUrl = Array.from(urlSet).some((u) => u.toLowerCase().includes(cleaned.toLowerCase()));
    if (!alreadyInEmail && !alreadyInUrl) {
      urlSet.add(`https://${cleaned}`);
    }
  }

  const phones = Array.from(
    new Set(
      (text.match(PHONE_REGEX) ?? []).filter((p) => {
        const digits = p.replace(/\D/g, '');
        return digits.length >= 10 && digits.length <= 15;
      })
    )
  ).slice(0, 10);

  const emails = Array.from(new Set(text.match(EMAIL_REGEX) ?? [])).slice(0, 10);
  const moneyAmounts = Array.from(new Set(text.match(MONEY_REGEX) ?? [])).slice(0, 10);
  const deadlines = Array.from(new Set(text.match(DEADLINE_REGEX) ?? [])).slice(0, 10);

  // Extract candidate factual claims (sentences with numbers, "breaking", "confirmed", "WHO", "RBI", "govt", "cure", etc.)
  const sentences = text
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.length <= 320);

  const factualClaims = sentences
    .filter((s) =>
      /\b(announced|banned|free|died|dead|cured?|virus|vaccine|government|govt|ministry|WHO|RBI|UNESCO|NASA|tax|scheme|subsidy|yojana|official|confirmed|scientists|research|सरकार|मुफ्त|योजना|इलाज|प्रतिबंध)\b/i.test(
        s
      )
    )
    .slice(0, 4);

  return {
    urls: Array.from(urlSet).slice(0, 8),
    phones,
    emails,
    moneyAmounts,
    deadlines,
    senderNames: [],
    logosDetected: [],
    factualClaims,
  };
}

export interface VisionExtractionResult {
  extractedText: string;
  senderNames: string[];
  logosDetected: string[];
  urlsFound: string[];
  phonesFound: string[];
  boundingBoxes: BoundingBox[];
}

/**
 * Step A (Screenshot): Uses Gemini multimodal vision to extract full OCR text,
 * sender names, brand logos, URLs, phone numbers, and normalized [0..1000]
 * bounding boxes for suspicious elements so the UI can highlight them directly on the image.
 */
export async function extractFromScreenshot(
  base64Data: string,
  mimeType: string
): Promise<VisionExtractionResult> {
  const ai = getGeminiClient();

  const prompt = [
    'You are performing Step A (OCR & visual forensics extraction) for ScamShield.',
    'Carefully inspect the uploaded screenshot (chat, SMS, email, payment request, job offer, or social post).',
    '1. Transcribe ALL visible text faithfully in original language(s) into `extractedText`.',
    '2. List sender names/handles (`senderNames`), any brand/bank/govt logos (`logosDetected`), any URLs/domains (`urlsFound`), and any phone numbers (`phonesFound`).',
    '3. Identify up to 6 visually or textually suspicious regions on the image (such as urgency threats, OTP/PIN/fee requests, fake brand logos, mismatched sender addresses, suspicious links, QR/payment demands, or "Forwarded many times" banners).',
    '4. For each suspicious region, output `boundingBoxes` with `box_2d: [ymin, xmin, ymax, xmax]` normalized to 0-1000 integers, a short `label`, a plain-language `reason`, and `severity` ("high" or "medium").',
    'Only report elements actually visible in the image. Do not invent text or boxes.',
  ].join('\n');

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        { text: prompt },
      ],
    },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          extractedText: { type: Type.STRING },
          senderNames: { type: Type.ARRAY, items: { type: Type.STRING } },
          logosDetected: { type: Type.ARRAY, items: { type: Type.STRING } },
          urlsFound: { type: Type.ARRAY, items: { type: Type.STRING } },
          phonesFound: { type: Type.ARRAY, items: { type: Type.STRING } },
          boundingBoxes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                box_2d: {
                  type: Type.ARRAY,
                  items: { type: Type.INTEGER },
                },
                label: { type: Type.STRING },
                reason: { type: Type.STRING },
                severity: { type: Type.STRING },
              },
              required: ['box_2d', 'label', 'reason', 'severity'],
            },
          },
        },
        required: [
          'extractedText',
          'senderNames',
          'logosDetected',
          'urlsFound',
          'phonesFound',
          'boundingBoxes',
        ],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = JSON.parse(raw) as Partial<VisionExtractionResult>;

  const validBoxes: BoundingBox[] = (parsed.boundingBoxes ?? [])
    .filter(
      (b): b is BoundingBox =>
        Array.isArray(b.box_2d) &&
        b.box_2d.length === 4 &&
        b.box_2d.every((n) => typeof n === 'number' && n >= 0 && n <= 1000) &&
        b.box_2d[2] > b.box_2d[0] &&
        b.box_2d[3] > b.box_2d[1]
    )
    .slice(0, 6)
    .map((b) => ({
      box_2d: b.box_2d,
      label: String(b.label || 'Suspicious element').slice(0, 60),
      reason: String(b.reason || '').slice(0, 180),
      severity: b.severity === 'high' ? 'high' : 'medium',
    }));

  return {
    extractedText: parsed.extractedText ?? '',
    senderNames: Array.isArray(parsed.senderNames) ? parsed.senderNames.slice(0, 8) : [],
    logosDetected: Array.isArray(parsed.logosDetected) ? parsed.logosDetected.slice(0, 8) : [],
    urlsFound: Array.isArray(parsed.urlsFound) ? parsed.urlsFound.slice(0, 8) : [],
    phonesFound: Array.isArray(parsed.phonesFound) ? parsed.phonesFound.slice(0, 8) : [],
    boundingBoxes: validBoxes,
  };
}
