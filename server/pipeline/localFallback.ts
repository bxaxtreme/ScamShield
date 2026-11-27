import type {
  ExtractedEntities,
  MisinformationReport,
  RedFlag,
  RuleSignal,
  ScamShieldAnalysis,
  SupportedLanguage,
  UrlReport,
  Verdict,
} from '../../src/types/scamshield.ts';

const DISCLAIMERS: Record<SupportedLanguage, string> = {
  en: 'This is guidance, not legal or financial advice.',
  hi: 'यह केवल सुरक्षा मार्गदर्शन है, कानूनी या वित्तीय सलाह नहीं है।',
};

/**
 * Deterministic zero-API-key fallback engine so ScamShield always delivers
 * accurate scam, link, and misinformation guidance even when GEMINI_API_KEY
 * is not provided or an upstream AI call is unavailable.
 */
export function buildDeterministicAnalysis(params: {
  combinedText: string;
  entities: ExtractedEntities;
  ruleSignals: RuleSignal[];
  urlReports: UrlReport[];
  misinfoHint: MisinformationReport | null;
  detectedLanguage: SupportedLanguage;
  responseLanguage: SupportedLanguage;
  piiRedactedCount: number;
  startTime: number;
}): ScamShieldAnalysis {
  const {
    combinedText,
    entities,
    ruleSignals,
    urlReports,
    misinfoHint,
    detectedLanguage,
    responseLanguage,
    piiRedactedCount,
    startTime,
  } = params;

  const isHi = responseLanguage === 'hi';
  const redFlags: RedFlag[] = [];
  const safeSignals: string[] = [];
  const uncertainties: string[] = [];

  let riskScore = 8;

  for (const sig of ruleSignals) {
    riskScore += sig.weight;
    redFlags.push({
      flag: sig.title,
      explanation: sig.description,
      evidence: sig.matchedText,
    });
  }

  for (const urlRep of urlReports) {
    if (urlRep.isIpAddress) riskScore += 28;
    if (urlRep.isShortener) riskScore += 18;
    if (urlRep.suspiciousTld) riskScore += 24;
    if (urlRep.excessiveSubdomains) riskScore += 18;
    if (urlRep.hasPunycodeOrHomoglyph) riskScore += 30;
    if (urlRep.lookalikeTarget) riskScore += 38;
    if (urlRep.domainAgeDays !== null && urlRep.domainAgeDays < 45) riskScore += 25;
    if (urlRep.safeBrowsingFlagged) riskScore += 45;
    if (urlRep.virusTotalPositives && urlRep.virusTotalPositives > 0) riskScore += 40;

    for (const note of urlRep.riskNotes) {
      redFlags.push({
        flag: isHi ? 'संदिग्ध लिंक संकेत' : 'Suspicious link structure',
        explanation: note,
        evidence: urlRep.originalUrl,
      });
    }

    if (urlRep.riskNotes.length === 0 && !urlRep.fetchError) {
      safeSignals.push(
        isHi
          ? `लिंक "${urlRep.hostname}" की संरचना सामान्य दिखती है।`
          : `Link "${urlRep.hostname}" has no obvious lookalike or high-risk domain traits.`
      );
    }

    if (urlRep.fetchError) {
      uncertainties.push(urlRep.fetchError);
    }
  }

  const hasViralMisinfoCues =
    /\b(forwarded\s+(?:many\s+times|as\s+received)|share\s+(?:with|to)\s+\d+|share\s+before\s+(?:it\s+is\s+)?deleted|miracle\s+cure|100%\s+proven|unesco|free\s+(?:5g\s+)?laptop|media\s+won'?t\s+show)\b/i.test(
      combinedText
    ) ||
    /(?:आगे\s+भेजें|ज्यादा\s+से\s+ज्यादा\s+शेयर|मीडिया\s+नहीं\s+दिखाएगा|चमत्कारी\s+इलाज|मुफ्त\s+लैपटॉप)/i.test(
      combinedText
    );

  if (hasViralMisinfoCues) {
    riskScore = Math.max(riskScore, 68);
    redFlags.push({
      flag: isHi ? 'वायरल अफवाह या दबाव के संकेत' : 'Viral forward / rumor pattern',
      explanation: isHi
        ? 'बिना किसी आधिकारिक स्रोत के तुरंत शेयर करने का दबाव डालता है।'
        : 'Uses anonymous forwarding pressure or sensational claims without a verifiable source.',
      evidence: combinedText.slice(0, 120),
    });
  }

  const clampedScore = Math.max(4, Math.min(98, Math.round(riskScore)));

  let verdict: Verdict = 'likely_safe';
  if (hasViralMisinfoCues && clampedScore >= 55 && !ruleSignals.some((r) => r.category === 'credential_request')) {
    verdict = 'misinformation';
  } else if (clampedScore >= 65) {
    verdict = 'likely_scam';
  } else if (clampedScore >= 32) {
    verdict = 'suspicious';
  } else if (entities.factualClaims.length > 0 && redFlags.length === 0) {
    verdict = 'unverified';
  }

  if (redFlags.length === 0 && safeSignals.length === 0) {
    safeSignals.push(
      isHi
        ? 'इसमें OTP, पिन, पैसे या संदिग्ध लिंक की मांग नहीं दिखी।'
        : 'No requests for OTPs, passwords, urgent payments, or suspicious links were found.'
    );
  }

  if (uncertainties.length === 0) {
    uncertainties.push(
      isHi
        ? 'यह जांच स्वचालित नियमों और लिंक संकेतों पर आधारित है; भेजने वाले की असली पहचान की पुष्टि नहीं की जा सकती।'
        : 'Automated rules and link structure were checked, but the sender’s real-world identity cannot be independently verified.'
    );
  }

  const summary = isHi
    ? verdict === 'likely_scam'
      ? 'इस संदेश या लिंक में धोखाधड़ी के कई स्पष्ट संकेत हैं। किसी भी लिंक पर क्लिक न करें और न ही कोई OTP, PIN या पैसा साझा करें।'
      : verdict === 'misinformation'
      ? 'यह संदेश बिना भरोसेमंद स्रोत के वायरल अफवाह या गलत जानकारी जैसा दिखता है। आगे भेजने से पहले आधिकारिक वेबसाइट से पुष्टि करें।'
      : verdict === 'suspicious'
      ? 'इसमें कुछ सावधानी वाले संकेत मिले हैं। किसी भी अनजान लिंक या पैसे की मांग पर भरोसा करने से पहले अलग से जांच करें।'
      : 'इसमें धोखाधड़ी के आम संकेत नहीं मिले हैं, फिर भी हमेशा भेजने वाले की पहचान सुनिश्चित करें।'
    : verdict === 'likely_scam'
    ? 'This submission shows strong warning signs of a scam or phishing attempt. Do not click any links, send money, or share codes like OTPs or PINs.'
    : verdict === 'misinformation'
    ? 'This looks like an unverified viral claim or misinformation forward designed to make people share without checking. Verify with an official source before forwarding.'
    : verdict === 'suspicious'
    ? 'A few warning signs appeared in this message or link. Treat it carefully and verify directly through an official app or phone number before acting.'
    : 'No common scam or phishing patterns were spotted here. Still, always be sure you recognize the sender before sharing personal details.';

  const whatToDo = isHi
    ? verdict === 'likely_safe'
      ? [
          'सामान्य सावधानी रखें और कोई भी संवेदनशील जानकारी जांच कर ही साझा करें।',
          'अगर किसी बैंक या सेवा की बात हो, तो हमेशा आधिकारिक ऐप से पुष्टि करें।',
        ]
      : [
          'इस संदेश या लिंक को बिना खोले तुरंत बंद या डिलीट करें।',
          'यदि यह बैंक या सरकारी विभाग के नाम से है, तो आधिकारिक वेबसाइट या कार्ड के पीछे दिए नंबर पर कॉल करें।',
          'परिवार के बुजुर्गों को भी इस तरह के झांसे से सावधान करें।',
        ]
    : verdict === 'likely_safe'
    ? [
        'Proceed normally while keeping standard privacy habits.',
        'If this mentions an account or appointment, verify inside the official app if unsure.',
      ]
    : [
        'Ignore and delete this message without tapping any links.',
        'If it claims to be your bank, courier, or utility provider, contact them using their official app or the number on your card.',
        'Warn family members if they received the same forward.',
      ];

  const whatNotToDo = isHi
    ? [
        'कभी भी अपना OTP, ATM PIN, पासवर्ड या CVV न बताएं।',
        'AnyDesk, TeamViewer या कोई भी स्क्रीन-शेयरिंग ऐप इंस्टॉल न करें।',
        'पैसे पाने के लिए कभी भी UPI PIN न डालें।',
      ]
    : [
        'Never share an OTP, PIN, password, or bank card details.',
        'Do not install remote-access apps like AnyDesk or TeamViewer.',
        'Never send money, gift cards, or approve a UPI collect request to claim a prize.',
      ];

  const isIndianContext = /₹|rs\.?|inr|sbi|hdfc|icici|upi|aadhaar|india\s*post|रुपये/i.test(
    combinedText
  );

  const reportTo = isIndianContext
    ? [
        isHi
          ? 'भारत में साइबर हेल्पलाइन 1930 पर कॉल करें या cybercrime.gov.in पर रिपोर्ट करें।'
          : 'In India, call the National Cyber Crime Helpline at 1930 or report at cybercrime.gov.in.',
        isHi
          ? 'संदिग्ध SMS/कॉल की शिकायत Chakshu (sancharsaathi.gov.in) पर करें।'
          : 'Report suspicious SMS or calls on Sanchar Saathi Chakshu (sancharsaathi.gov.in).',
      ]
    : [
        'Report phishing texts by forwarding them to 7726 (SPAM) in many countries.',
        'In the US, report scams at reportfraud.ftc.gov; in the UK, use actionfraud.police.uk; in India, call 1930.',
      ];

  return {
    verdict,
    risk_score: clampedScore,
    confidence: redFlags.length >= 2 ? 'high' : 'medium',
    summary,
    red_flags: redFlags.slice(0, 6),
    safe_signals: safeSignals,
    what_to_do: whatToDo,
    what_not_to_do: whatNotToDo,
    report_to: reportTo,
    uncertainties,
    detectedLanguage,
    responseLanguage,
    extractedText: combinedText,
    entities,
    ruleSignals,
    urlReports,
    misinformationReport: misinfoHint,
    boundingBoxes: [],
    piiRedactedCount,
    processingTimeMs: Math.max(120, Date.now() - startTime),
    disclaimer: DISCLAIMERS[responseLanguage],
  };
}
