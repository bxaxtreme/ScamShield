import type { ScamShieldAnalysis, ShareableReport } from '../types/scamshield';
import { UI_STRINGS } from '../i18n/strings';

/**
 * Builds a privacy-preserving shareable payload that EXCLUDES original message
 * text, screenshots, URLs, phone numbers, and personal details.
 */
export function buildShareableReport(analysis: ScamShieldAnalysis): ShareableReport {
  return {
    verdict: analysis.verdict,
    risk_score: analysis.risk_score,
    confidence: analysis.confidence,
    summary: analysis.summary,
    flagTitles: analysis.red_flags.map((f) => f.flag).slice(0, 5),
    what_to_do: analysis.what_to_do.slice(0, 5),
    what_not_to_do: analysis.what_not_to_do.slice(0, 4),
    report_to: analysis.report_to.slice(0, 3),
    language: analysis.responseLanguage,
    checkedAt: new Date().toISOString().slice(0, 10),
  };
}

export function encodeShareableHash(report: ShareableReport): string {
  const json = JSON.stringify(report);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  const base64url = btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `#report=${base64url}`;
}

export function decodeShareableHash(hash: string): ShareableReport | null {
  try {
    if (!hash.startsWith('#report=')) return null;
    const token = hash.slice('#report='.length);
    const base64 = token.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    const binary = atob(base64 + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as ShareableReport;
    if (!parsed || !parsed.verdict || typeof parsed.risk_score !== 'number') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function formatFamilyWarningText(analysis: ScamShieldAnalysis): string {
  const lang = analysis.responseLanguage;
  const strings = UI_STRINGS[lang];
  const verdictLabel = strings.verdictLabels[analysis.verdict];

  if (lang === 'hi') {
    const flags = analysis.red_flags
      .slice(0, 3)
      .map((f) => `• ${f.flag}`)
      .join('\n');
    const actions = analysis.what_not_to_do
      .slice(0, 2)
      .map((a) => `• ${a}`)
      .join('\n');

    return [
      `⚠️ ScamShield सुरक्षा चेतावनी: ${verdictLabel} (जोखिम: ${analysis.risk_score}/100)`,
      '',
      analysis.summary,
      flags ? `\nमुख्य खतरे के संकेत:\n${flags}` : '',
      actions ? `\nसावधानी (यह न करें):\n${actions}` : '',
      '',
      `नोट: ${analysis.disclaimer}`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  const flags = analysis.red_flags
    .slice(0, 3)
    .map((f) => `• ${f.flag}`)
    .join('\n');
  const actions = analysis.what_not_to_do
    .slice(0, 2)
    .map((a) => `• ${a}`)
    .join('\n');

  return [
    `⚠️ ScamShield Safety Alert: ${verdictLabel} (Risk Score: ${analysis.risk_score}/100)`,
    '',
    analysis.summary,
    flags ? `\nWarning signs found:\n${flags}` : '',
    actions ? `\nWhat to avoid:\n${actions}` : '',
    '',
    `Note: ${analysis.disclaimer}`,
  ]
    .filter(Boolean)
    .join('\n');
}
