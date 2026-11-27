import type {
  ExtractedEntities,
  LanguagePreference,
  RedFlag,
  RuleSignal,
  ScamShieldAnalysis,
  SupportedLanguage,
  UrlReport,
  Verdict,
} from '../types/scamshield';

const SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'is.gd',
  'cutt.ly',
  'ow.ly',
  'shorturl.at',
  'tiny.cc',
  'rebrand.ly',
  'buff.ly',
  'goo.gl',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'tk',
  'gq',
  'ml',
  'cf',
  'ga',
  'zip',
  'mov',
  'club',
  'vip',
  'icu',
  'work',
  'loan',
  'win',
  'bid',
]);

const KNOWN_BRANDS = [
  { brand: 'PayPal', domain: 'paypal.com' },
  { brand: 'Amazon', domain: 'amazon.com' },
  { brand: 'Amazon India', domain: 'amazon.in' },
  { brand: 'Google', domain: 'google.com' },
  { brand: 'Microsoft', domain: 'microsoft.com' },
  { brand: 'Apple', domain: 'apple.com' },
  { brand: 'Netflix', domain: 'netflix.com' },
  { brand: 'SBI', domain: 'sbi.co.in' },
  { brand: 'HDFC Bank', domain: 'hdfcbank.com' },
  { brand: 'ICICI Bank', domain: 'icicibank.com' },
  { brand: 'FedEx', domain: 'fedex.com' },
  { brand: 'DHL', domain: 'dhl.com' },
  { brand: 'India Post', domain: 'indiapost.gov.in' },
  { brand: 'Income Tax India', domain: 'incometax.gov.in' },
  { brand: 'WhatsApp', domain: 'whatsapp.com' },
];

function detectLang(text: string): SupportedLanguage {
  const m = text.match(/[\u0900-\u097F]/g);
  return m && m.length >= 3 ? 'hi' : 'en';
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function inspectUrlInBrowser(rawUrl: string, liveIssueNote: string): UrlReport {
  const normalized = /^https?:\/\//i.test(rawUrl.trim())
    ? rawUrl.trim()
    : `https://${rawUrl.trim()}`;

  try {
    const parsed = new URL(normalized);
    const host = parsed.hostname.toLowerCase();
    const cleanHost = host.replace(/^www\./, '');
    const isIpAddress = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':');
    const isShortener = SHORTENERS.has(cleanHost);
    const tld = host.split('.').pop() ?? '';
    const suspiciousTld = SUSPICIOUS_TLDS.has(tld) ? `.${tld}` : null;
    const excessiveSubdomains = host.split('.').length >= 4 && !isIpAddress;
    const hasPunycodeOrHomoglyph = host.includes('xn--') || /[^\x00-\x7F]/.test(host);

    const normalizeConfusables = (v: string) =>
      v
        .replace(/0/g, 'o')
        .replace(/1/g, 'l')
        .replace(/3/g, 'e')
        .replace(/4/g, 'a')
        .replace(/5/g, 's')
        .replace(/7/g, 't')
        .replace(/rn/g, 'm');

    let lookalikeTarget: string | null = null;
    const parts = cleanHost.split('.');
    const rootLabel = parts.length >= 2 ? parts[parts.length - 2] : cleanHost;
    const hostTokens = rootLabel.split('-').filter(Boolean);
    const normalizedHost = normalizeConfusables(cleanHost);
    for (const target of KNOWN_BRANDS) {
      if (cleanHost === target.domain || cleanHost.endsWith(`.${target.domain}`)) break;
      const targetLabel = target.domain.split('.')[0];
      if (
        targetLabel.length >= 3 &&
        (cleanHost.includes(targetLabel) || normalizedHost.includes(targetLabel))
      ) {
        lookalikeTarget = `${target.brand} (${target.domain})`;
        break;
      }
      for (const token of [rootLabel, ...hostTokens]) {
        const normToken = normalizeConfusables(token);
        if (
          targetLabel.length >= 4 &&
          (levenshtein(token, targetLabel) <= 2 || levenshtein(normToken, targetLabel) <= 1)
        ) {
          lookalikeTarget = `${target.brand} (${target.domain})`;
          break;
        }
      }
      if (lookalikeTarget) break;
    }

    const riskNotes: string[] = [];
    if (isIpAddress) riskNotes.push('Uses a raw IP address instead of a normal domain name.');
    if (isShortener) riskNotes.push('Uses a link shortener that hides the true destination.');
    if (suspiciousTld) riskNotes.push(`Uses a high-risk domain ending (${suspiciousTld}).`);
    if (excessiveSubdomains) riskNotes.push('Contains unusually many subdomains.');
    if (hasPunycodeOrHomoglyph) riskNotes.push('Contains lookalike special characters.');
    if (lookalikeTarget) riskNotes.push(`Looks like a copycat of ${lookalikeTarget}.`);

    return {
      originalUrl: rawUrl,
      finalUrl: normalized,
      hostname: host,
      redirectChain: [normalized],
      isIpAddress,
      isShortener,
      suspiciousTld,
      excessiveSubdomains,
      hasPunycodeOrHomoglyph,
      lookalikeTarget,
      domainAgeDays: null,
      domainCreatedAt: null,
      safeBrowsingFlagged: null,
      virusTotalPositives: null,
      fetchError: liveIssueNote,
      pageTitle: null,
      riskNotes,
    };
  } catch {
    return {
      originalUrl: rawUrl,
      finalUrl: rawUrl,
      hostname: '',
      redirectChain: [],
      isIpAddress: false,
      isShortener: false,
      suspiciousTld: null,
      excessiveSubdomains: false,
      hasPunycodeOrHomoglyph: false,
      lookalikeTarget: null,
      domainAgeDays: null,
      domainCreatedAt: null,
      safeBrowsingFlagged: null,
      virusTotalPositives: null,
      fetchError: 'Currently issues are there detecting this link — it will be fixing soon.',
      pageTitle: null,
      riskNotes: ['The link format looks malformed.'],
    };
  }
}

export function runClientFallbackAnalysis(params: {
  text: string;
  url: string;
  language: LanguagePreference;
  hadBackendIssue?: boolean;
}): ScamShieldAnalysis {
  const start = Date.now();
  const combinedText = [params.text.trim(), params.url.trim()].filter(Boolean).join('\n');
  const detectedLanguage = detectLang(combinedText);
  const responseLanguage: SupportedLanguage =
    params.language === 'en' || params.language === 'hi'
      ? params.language
      : detectedLanguage;
  const isHi = responseLanguage === 'hi';

  const urlSet = new Set<string>();
  const urlMatches = combinedText.match(/\b(?:https?:\/\/|www\.)[^\s<>"'`)\]]+/gi) ?? [];
  for (const m of urlMatches) {
    urlSet.add(m.startsWith('http') ? m : `https://${m}`);
  }
  if (params.url.trim()) {
    const u = params.url.trim();
    urlSet.add(/^https?:\/\//i.test(u) ? u : `https://${u}`);
  }

  const urls = Array.from(urlSet).slice(0, 5);
  const liveIssueNote = params.hadBackendIssue
    ? 'Currently issues are there fetching live link info — it will be fixing soon. Structural link checks still ran.'
    : 'Live redirect tracing was skipped in browser-only mode; structural link checks ran.';

  const urlReports = urls.map((u) => inspectUrlInBrowser(u, liveIssueNote));

  const ruleDefs: Array<{
    id: string;
    category: RuleSignal['category'];
    title: string;
    description: string;
    weight: number;
    regex: RegExp;
  }> = [
    {
      id: 'urgency',
      category: 'urgency',
      title: isHi ? 'तुरंत कार्रवाई का दबाव' : 'Urgency or account block threat',
      description: isHi
        ? 'खाता बंद होने या गिरफ्तारी का डर दिखाकर तुरंत कदम उठाने का दबाव डालता है।'
        : 'Pressures you to act right away using threats of account freeze or legal trouble.',
      weight: 24,
      regex: /\b(?:act\s+now|urgent|last\s+chance|within\s+\d+\s*(?:hours?|hrs?|minutes?)|will\s+be\s+(?:blocked|suspended|frozen)|police\s+complaint)\b|(?:तुरंत|अंतिम\s+चेतावनी|खाता\s+बंद|ब्लॉक|बिजली\s+काट)/i,
    },
    {
      id: 'otp_remote',
      category: 'credential_request',
      title: isHi ? 'OTP, PIN या स्क्रीन-शेयर ऐप की मांग' : 'Asks for OTP, PIN, or remote-access app',
      description: isHi
        ? 'असली बैंक कभी भी OTP, PIN या AnyDesk जैसा ऐप नहीं मांगते।'
        : 'Real banks and officials never ask for your OTP, PIN, or remote screen-sharing apps.',
      weight: 36,
      regex: /\b(?:otp|pin|cvv|password|anydesk|teamviewer|quicksupport)\b|(?:ओटीपी|एनीडेस्क|पिन)/i,
    },
    {
      id: 'payment_trap',
      category: 'payment_trap',
      title: isHi ? 'अग्रिम शुल्क या गिफ्ट कार्ड की मांग' : 'Requests advance fee or gift card',
      description: isHi
        ? 'इनाम या पार्सल के नाम पर पहले पैसे, UPI या गिफ्ट कार्ड मांगना धोखाधड़ी का संकेत है।'
        : 'Demanding upfront clearance fees, registration fees, or gift cards is a classic scam pattern.',
      weight: 30,
      regex: /\b(?:gift\s*card|processing\s+fee|clearance\s+fee|registration\s+fee|bitcoin|crypto)\b|(?:प्रोसेसिंग\s+फीस|रजिस्ट्रेशन\s+फीस|गिफ्ट\s+कार्ड)/i,
    },
    {
      id: 'too_good',
      category: 'too_good_to_be_true',
      title: isHi ? 'बहुत बड़ा इनाम या आसान कमाई का झांसा' : 'Unrealistic prize or easy daily income',
      description: isHi
        ? 'बिना मेहनत के रोज़ हज़ारों कमाने या लॉटरी जीतने के वादे अक्सर फर्जी होते हैं।'
        : 'Promises of unexpected lottery prizes or huge daily pay for simple likes are common traps.',
      weight: 26,
      regex: /\b(?:lottery|you\s+(?:have\s+)?won|earn\s+(?:₹|\$|rs\.?)\s*\d[\d,]+\s*(?:daily|per\s+day)|like\s+youtube\s+videos)\b|(?:लॉटरी|इनाम\s+जीता|रोज़\s+कमाएं)/i,
    },
  ];

  const ruleSignals: RuleSignal[] = [];
  const redFlags: RedFlag[] = [];
  let score = 8;

  for (const r of ruleDefs) {
    const m = combinedText.match(r.regex);
    if (m) {
      score += r.weight;
      ruleSignals.push({
        id: r.id,
        category: r.category,
        title: r.title,
        description: r.description,
        matchedText: m[0],
        weight: r.weight,
      });
      redFlags.push({
        flag: r.title,
        explanation: r.description,
        evidence: m[0],
      });
    }
  }

  for (const rep of urlReports) {
    if (rep.isIpAddress) score += 28;
    if (rep.isShortener) score += 18;
    if (rep.suspiciousTld) score += 24;
    if (rep.excessiveSubdomains) score += 18;
    if (rep.hasPunycodeOrHomoglyph) score += 30;
    if (rep.lookalikeTarget) score += 38;
    for (const note of rep.riskNotes) {
      redFlags.push({
        flag: isHi ? 'संदिग्ध लिंक संकेत' : 'Suspicious link structure',
        explanation: note,
        evidence: rep.originalUrl,
      });
    }
  }

  const hasViralMisinfo =
    /\b(forwarded\s+(?:many\s+times|as\s+received)|share\s+(?:with|to)\s+\d+|share\s+before\s+(?:it\s+is\s+)?deleted|miracle\s+cure|unesco|free\s+(?:5g\s+)?laptop)\b/i.test(
      combinedText
    ) ||
    /(?:आगे\s+भेजें|ज्यादा\s+से\s+ज्यादा\s+शेयर|मीडिया\s+नहीं\s+दिखाएगा|चमत्कारी\s+इलाज)/i.test(
      combinedText
    );

  if (hasViralMisinfo) {
    score = Math.max(score, 68);
    redFlags.push({
      flag: isHi ? 'वायरल अफवाह या दबाव' : 'Viral forward / unverified claim',
      explanation: isHi
        ? 'बिना भरोसेमंद स्रोत के लोगों को तुरंत आगे भेजने के लिए कहता है।'
        : 'Pressures users to forward an extraordinary claim with no reliable source.',
      evidence: combinedText.slice(0, 120),
    });
  }

  const riskScore = Math.max(4, Math.min(98, Math.round(score)));
  let verdict: Verdict = 'likely_safe';
  if (hasViralMisinfo && riskScore >= 55 && !ruleSignals.some((s) => s.category === 'credential_request')) {
    verdict = 'misinformation';
  } else if (riskScore >= 65) {
    verdict = 'likely_scam';
  } else if (riskScore >= 32) {
    verdict = 'suspicious';
  }

  const entities: ExtractedEntities = {
    urls,
    phones: [],
    emails: [],
    moneyAmounts: [],
    deadlines: [],
    senderNames: [],
    logosDetected: [],
    factualClaims: [],
  };

  return {
    verdict,
    risk_score: riskScore,
    confidence: redFlags.length >= 2 ? 'high' : 'medium',
    summary: isHi
      ? verdict === 'likely_scam'
        ? 'इसमें धोखाधड़ी के मजबूत संकेत मिले हैं। किसी भी लिंक पर क्लिक न करें और न ही OTP या पैसा साझा करें।'
        : verdict === 'misinformation'
        ? 'यह वायरल अफवाह या गलत जानकारी जैसा दिखता है। आगे भेजने से पहले आधिकारिक स्रोत से जांच करें।'
        : verdict === 'suspicious'
        ? 'इसमें कुछ संदिग्ध संकेत मिले हैं। भरोसा करने से पहले आधिकारिक स्रोत से जांच कर लें।'
        : 'इसमें धोखाधड़ी के आम संकेत नहीं मिले हैं, फिर भी अनजान भेजने वालों से सावधान रहें।'
      : verdict === 'likely_scam'
      ? 'This shows clear warning signs of a scam or phishing attempt. Do not click links, send money, or share any OTP or PIN.'
      : verdict === 'misinformation'
      ? 'This resembles an unverified viral forward or false claim. Confirm with a trusted news or official site before sharing.'
      : verdict === 'suspicious'
      ? 'Several caution signs appeared in this input. Verify directly through an official app or phone number before acting.'
      : 'No common scam or phishing tricks were spotted here. Keep normal privacy habits before replying.',
    red_flags: redFlags.slice(0, 6),
    safe_signals:
      redFlags.length === 0
        ? [
            isHi
              ? 'कोई संदिग्ध लिंक या OTP मांग नहीं मिली।'
              : 'No suspicious links, urgent threats, or OTP requests were found.',
          ]
        : [],
    what_to_do: isHi
      ? [
          'संदिग्ध लिंक पर क्लिक किए बिना संदेश हटा दें।',
          'बैंक या सेवा के आधिकारिक ऐप से ही जांच करें।',
        ]
      : [
          'Delete the message without tapping unknown links.',
          'Verify directly using the official app or number on the back of your card.',
        ],
    what_not_to_do: isHi
      ? [
          'OTP, ATM PIN या पासवर्ड किसी को न बताएं।',
          'AnyDesk या स्क्रीन-शेयरिंग ऐप इंस्टॉल न करें।',
        ]
      : [
          'Never share OTPs, PINs, passwords, or card numbers.',
          'Never install screen-sharing apps for strangers.',
        ],
    report_to: [
      isHi
        ? 'भारत में 1930 पर कॉल करें या cybercrime.gov.in पर रिपोर्ट करें।'
        : 'Report scams to your local cybercrime portal (1930 / cybercrime.gov.in in India, reportfraud.ftc.gov in the US).',
    ],
    uncertainties: params.hadBackendIssue
      ? ['Currently issues are there connecting to live servers — it will be fixing soon.']
      : ['Checked with local rule and structural link analysis.'],
    detectedLanguage,
    responseLanguage,
    extractedText: combinedText,
    entities,
    ruleSignals,
    urlReports,
    misinformationReport: null,
    boundingBoxes: [],
    piiRedactedCount: 0,
    processingTimeMs: Math.max(80, Date.now() - start),
    disclaimer: isHi
      ? 'यह केवल सुरक्षा मार्गदर्शन है, कानूनी या वित्तीय सलाह नहीं है।'
      : 'This is guidance, not legal or financial advice.',
  };
}
