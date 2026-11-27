import type { SupportedLanguage } from '../../src/types/scamshield.ts';

export interface RedactionResult {
  redactedText: string;
  redactionCount: number;
}

/**
 * Redacts personal phone numbers, email local parts, payment card numbers,
 * and national ID patterns before sending text to external LLM/search services.
 * Preserves domain names on emails so sender-domain mismatch checks still work.
 */
export function redactSensitivePii(text: string): RedactionResult {
  if (!text) return { redactedText: '', redactionCount: 0 };

  let count = 0;
  let output = text;

  // 1. Payment card numbers (13-19 digits with optional spaces or hyphens)
  output = output.replace(
    /\b(?:\d[ -]*?){13,19}\b/g,
    (match) => {
      const digitsOnly = match.replace(/\D/g, '');
      if (digitsOnly.length >= 13 && digitsOnly.length <= 19) {
        count += 1;
        return `[CARD_REDACTED_****${digitsOnly.slice(-4)}]`;
      }
      return match;
    }
  );

  // 2. Aadhaar-style 12-digit IDs (4-4-4)
  output = output.replace(/\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/g, () => {
    count += 1;
    return '[ID_REDACTED]';
  });

  // 3. SSN-style 3-2-4 IDs
  output = output.replace(/\b\d{3}-\d{2}-\d{4}\b/g, () => {
    count += 1;
    return '[ID_REDACTED]';
  });

  // 4. Phone numbers (international or local 10+ digit formats), avoiding URLs
  output = output.replace(
    /(?<!https?:\/\/[^\s]*)(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}\b/g,
    (match) => {
      const digits = match.replace(/\D/g, '');
      // Ignore short numbers, years, or money amounts without enough digits
      if (digits.length >= 10 && digits.length <= 15) {
        count += 1;
        return `[PHONE_REDACTED_${digits.slice(-2)}]`;
      }
      return match;
    }
  );

  // 5. Email addresses: redact local username, preserve domain for identity checks
  output = output.replace(
    /\b([a-zA-Z0-9._%+-]{2,})@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,
    (_m, _local, domain) => {
      count += 1;
      return `[USER_REDACTED]@${domain}`;
    }
  );

  return { redactedText: output, redactionCount: count };
}

/**
 * Detects whether text is primarily Hindi (Devanagari script or strong Hinglish cues)
 * vs English.
 */
export function detectLanguage(text: string): SupportedLanguage {
  if (!text) return 'en';

  const devanagariMatches = text.match(/[\u0900-\u097F]/g);
  if (devanagariMatches && devanagariMatches.length >= 3) {
    return 'hi';
  }

  return 'en';
}
