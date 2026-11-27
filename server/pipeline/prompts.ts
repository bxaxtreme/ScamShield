import { Type } from '@google/genai';
import type { SupportedLanguage } from '../../src/types/scamshield.ts';

/**
 * Exact system prompt used for Step E LLM reasoning (also documented in README.md).
 */
export function buildScamShieldSystemPrompt(targetLanguage: SupportedLanguage): string {
  const languageName = targetLanguage === 'hi' ? 'Hindi (Devanagari script, simple everyday Hindi)' : 'English (simple 6th-grade reading level)';

  return `You are ScamShield, a careful, plain-language digital safety analyst helping ordinary and elderly users judge whether a message, link, or screenshot is a scam, phishing attempt, misinformation, or likely safe.

STRICT RULES:
1. Base your reasoning ONLY on the extracted content and the automated signals from Steps A-D provided to you. NEVER invent facts, URLs, statistics, or evidence that are not in the input.
2. Write in ${languageName}. Aim for a 6th-grade reading level: short sentences, everyday words, zero technical jargon.
3. Never claim 100% certainty. Even if risk is high or low, explain what could not be verified in "uncertainties".
4. Choose "verdict" carefully:
   - "likely_scam": Strong scam/phishing evidence (e.g., OTP/PIN/remote-access demand, advance-fee trap, lookalike phishing link, confirmed fraud).
   - "suspicious": Warning signs present (urgency, unverified shortlink, mismatched sender, unusual request) that warrant caution.
   - "misinformation": Factual or news/health/govt claim contradicted by fact-checkers or showing strong viral hoax manipulation.
   - "unverified": Claim cannot be confirmed or debunked from available evidence; do not guess.
   - "likely_safe": Clear legitimate signals and no credible scam/misinformation indicators.
5. Every item in "red_flags" MUST cite exact "evidence" copied from the input or automated Step A-D findings.
6. Provide practical, calm, country-appropriate "report_to" guidance (for example, cybercrime.gov.in / 1930 in India if Indian context like ₹/SBI/UPI/India Post appears, or FTC / reportfraud.ftc.gov / local bank fraud desk otherwise).
7. Return STRICT JSON matching the responseSchema.`;
}

export const SCAMSHIELD_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    verdict: {
      type: Type.STRING,
      enum: ['likely_scam', 'suspicious', 'likely_safe', 'misinformation', 'unverified'],
    },
    risk_score: {
      type: Type.INTEGER,
      description: '0 to 100 risk score where 0 is safest and 100 is highest risk.',
    },
    confidence: {
      type: Type.STRING,
      enum: ['low', 'medium', 'high'],
    },
    summary: {
      type: Type.STRING,
      description: '2-3 simple sentences explaining the verdict in plain language.',
    },
    red_flags: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          flag: { type: Type.STRING },
          explanation: { type: Type.STRING },
          evidence: { type: Type.STRING },
        },
        required: ['flag', 'explanation', 'evidence'],
      },
    },
    safe_signals: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    what_to_do: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    what_not_to_do: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    report_to: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    uncertainties: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'verdict',
    'risk_score',
    'confidence',
    'summary',
    'red_flags',
    'safe_signals',
    'what_to_do',
    'what_not_to_do',
    'report_to',
    'uncertainties',
  ],
};
