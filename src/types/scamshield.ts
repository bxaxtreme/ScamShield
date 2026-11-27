export type Verdict =
  | 'likely_scam'
  | 'suspicious'
  | 'likely_safe'
  | 'misinformation'
  | 'unverified';

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export type SupportedLanguage = 'en' | 'hi';
export type LanguagePreference = 'auto' | SupportedLanguage;

export interface RedFlag {
  flag: string;
  explanation: string;
  evidence: string;
}

export interface BoundingBox {
  /** Normalized 0-1000 coordinates: [ymin, xmin, ymax, xmax] */
  box_2d: [number, number, number, number];
  label: string;
  reason: string;
  severity: 'high' | 'medium';
}

export interface ExtractedEntities {
  urls: string[];
  phones: string[];
  emails: string[];
  moneyAmounts: string[];
  deadlines: string[];
  senderNames: string[];
  logosDetected: string[];
  factualClaims: string[];
}

export interface RuleSignal {
  id: string;
  category:
    | 'urgency'
    | 'credential_request'
    | 'payment_trap'
    | 'too_good_to_be_true'
    | 'impersonation'
    | 'formatting_oddity'
    | 'sender_mismatch'
    | 'manipulation';
  title: string;
  description: string;
  matchedText: string;
  weight: number;
}

export interface UrlReport {
  originalUrl: string;
  finalUrl: string;
  hostname: string;
  redirectChain: string[];
  isIpAddress: boolean;
  isShortener: boolean;
  suspiciousTld: string | null;
  excessiveSubdomains: boolean;
  hasPunycodeOrHomoglyph: boolean;
  lookalikeTarget: string | null;
  domainAgeDays: number | null;
  domainCreatedAt: string | null;
  safeBrowsingFlagged: boolean | null;
  virusTotalPositives: number | null;
  fetchError: string | null;
  pageTitle: string | null;
  riskNotes: string[];
}

export interface FactCheckSource {
  title: string;
  uri: string;
}

export interface MisinformationReport {
  hasFactualClaims: boolean;
  claimsChecked: string[];
  assessment: string;
  manipulationSignals: string[];
  sources: FactCheckSource[];
}

export interface ScamShieldAnalysis {
  verdict: Verdict;
  risk_score: number;
  confidence: ConfidenceLevel;
  summary: string;
  red_flags: RedFlag[];
  safe_signals: string[];
  what_to_do: string[];
  what_not_to_do: string[];
  report_to: string[];
  uncertainties: string[];
  // Enriched UI metadata (not invented by LLM; computed directly from Steps A-D)
  detectedLanguage: SupportedLanguage;
  responseLanguage: SupportedLanguage;
  extractedText: string;
  entities: ExtractedEntities;
  ruleSignals: RuleSignal[];
  urlReports: UrlReport[];
  misinformationReport: MisinformationReport | null;
  boundingBoxes: BoundingBox[];
  piiRedactedCount: number;
  processingTimeMs: number;
  disclaimer: string;
}

export interface ShareableReport {
  verdict: Verdict;
  risk_score: number;
  confidence: ConfidenceLevel;
  summary: string;
  flagTitles: string[];
  what_to_do: string[];
  what_not_to_do: string[];
  report_to: string[];
  language: SupportedLanguage;
  checkedAt: string;
}

export interface HistoryEntry {
  id: string;
  checkedAt: string;
  inputType: 'text' | 'url' | 'screenshot' | 'combined';
  previewSnippet: string;
  analysis: ScamShieldAnalysis;
}

export interface TestCase {
  id: string;
  category: 'scam' | 'safe' | 'misinformation';
  title: string;
  language: SupportedLanguage;
  inputType: 'text' | 'url';
  text?: string;
  url?: string;
  expectedVerdict: Verdict;
  whyNote: string;
}
