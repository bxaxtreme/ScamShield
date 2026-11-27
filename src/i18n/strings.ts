import type { SupportedLanguage, Verdict } from '../types/scamshield';

export interface UiStrings {
  brandName: string;
  navProblem: string;
  navChecker: string;
  navExamples: string;
  navHowItWorks: string;
  navPrivacy: string;
  navFaq: string;
  navMenu: string;
  navCta: string;
  heroTitle: string;
  heroSubtitle: string;
  tabText: string;
  tabLink: string;
  tabScreenshot: string;
  textPlaceholder: string;
  linkPlaceholder: string;
  uploadTitle: string;
  uploadHint: string;
  trySampleScreenshot: string;
  analyzeButton: string;
  analyzingButton: string;
  clearAll: string;
  languageLabel: string;
  largePrintLabel: string;
  historyOffLabel: string;
  historyOnLabel: string;
  deleteMyData: string;
  dataDeletedMsg: string;
  riskMeterLabel: string;
  confidenceLabel: string;
  whyWeThinkThis: string;
  highlightedInputTitle: string;
  whatToDoTitle: string;
  whatNotToDoTitle: string;
  reportToTitle: string;
  uncertaintiesTitle: string;
  safeSignalsTitle: string;
  urlCheckTitle: string;
  factCheckTitle: string;
  copyFamilyWarning: string;
  copiedWarning: string;
  shareSafeLink: string;
  copiedShareLink: string;
  sharedReportBanner: string;
  backToChecker: string;
  analyzingSteps: string[];
  verdictLabels: Record<Verdict, string>;
  confidenceLabels: Record<'low' | 'medium' | 'high', string>;
}

export const UI_STRINGS: Record<SupportedLanguage, UiStrings> = {
  en: {
    brandName: 'ScamShield',
    navProblem: 'Why It Matters',
    navChecker: 'Checker',
    navExamples: 'Test Cases',
    navHowItWorks: 'How It Works',
    navPrivacy: 'Privacy',
    navFaq: 'FAQ',
    navMenu: 'Menu',
    navCta: 'Check Now',
    heroTitle: 'Is this message, link, or screenshot safe?',
    heroSubtitle:
      'Paste any suspicious text, web link, or screenshot. ScamShield explains in plain, everyday words if it looks like a scam or false claim, and what to do next.',
    tabText: 'Paste Text',
    tabLink: 'Paste Link',
    tabScreenshot: 'Upload Screenshot',
    textPlaceholder:
      'Paste an SMS, WhatsApp forward, email, job offer, or social media post here...',
    linkPlaceholder: 'Paste a website link (for example, https://example.com)',
    uploadTitle: 'Choose a screenshot image',
    uploadHint: 'PNG, JPG, WebP, or GIF up to 5 MB. You can also drop an image here.',
    trySampleScreenshot: 'Load sample scam screenshot',
    analyzeButton: 'Check Safety Now',
    analyzingButton: 'Checking carefully...',
    clearAll: 'Clear',
    languageLabel: 'Answer language',
    largePrintLabel: 'Large Print',
    historyOffLabel: 'Private mode (nothing saved)',
    historyOnLabel: 'Save checks on this device',
    deleteMyData: 'Delete My Data',
    dataDeletedMsg: 'All saved checks and inputs on this device have been erased.',
    riskMeterLabel: 'Risk score',
    confidenceLabel: 'Confidence',
    whyWeThinkThis: 'Why we think this',
    highlightedInputTitle: 'Suspicious parts spotted in your submission',
    whatToDoTitle: 'What should I do now?',
    whatNotToDoTitle: 'What to avoid',
    reportToTitle: 'Where you can report this',
    uncertaintiesTitle: 'What could not be verified',
    safeSignalsTitle: 'Signs that look normal',
    urlCheckTitle: 'Link safety inspection',
    factCheckTitle: 'Fact-check & news verification',
    copyFamilyWarning: 'Copy warning for family/friends',
    copiedWarning: 'Warning copied — ready to paste in WhatsApp or SMS',
    shareSafeLink: 'Share safe result link',
    copiedShareLink: 'Private-info-free link copied',
    sharedReportBanner:
      'Shared safety summary — original private message, phone numbers, and screenshots are never included.',
    backToChecker: 'Check another message',
    analyzingSteps: [
      'Extracting text and key clues',
      'Checking links and domain age',
      'Looking for scam red flags',
      'Writing plain-language explanation',
    ],
    verdictLabels: {
      likely_scam: 'Likely Scam',
      suspicious: 'Suspicious — Be Careful',
      misinformation: 'Likely Misinformation',
      unverified: 'Unverified Claim',
      likely_safe: 'Likely Safe',
    },
    confidenceLabels: {
      low: 'Low confidence',
      medium: 'Medium confidence',
      high: 'High confidence',
    },
  },
  hi: {
    brandName: 'ScamShield',
    navProblem: 'समस्या',
    navChecker: 'जांच करें',
    navExamples: 'उदाहरण',
    navHowItWorks: 'प्रक्रिया',
    navPrivacy: 'गोपनीयता',
    navFaq: 'सवाल-जवाब',
    navMenu: 'मेनू',
    navCta: 'अभी जांचें',
    heroTitle: 'क्या यह संदेश, लिंक या स्क्रीनशॉट सुरक्षित है?',
    heroSubtitle:
      'कोई भी संदिग्ध SMS, WhatsApp संदेश, लिंक या स्क्रीनशॉट यहां डालें। ScamShield सरल भाषा में बताएगा कि यह धोखाधड़ी या झूठी खबर है या नहीं, और आगे क्या करना चाहिए।',
    tabText: 'संदेश लिखें',
    tabLink: 'लिंक डालें',
    tabScreenshot: 'स्क्रीनशॉट अपलोड',
    textPlaceholder:
      'यहां कोई SMS, WhatsApp फॉरवर्ड, ईमेल, नौकरी का ऑफर या पोस्ट पेस्ट करें...',
    linkPlaceholder: 'यहां वेबसाइट लिंक डालें (जैसे https://example.com)',
    uploadTitle: 'स्क्रीनशॉट फोटो चुनें',
    uploadHint: 'PNG, JPG, WebP या GIF (अधिकतम 5 MB)। आप फोटो यहां खींचकर भी छोड़ सकते हैं।',
    trySampleScreenshot: 'नमूना घोटाला स्क्रीनशॉट आज़माएं',
    analyzeButton: 'अभी सुरक्षा जांचें',
    analyzingButton: 'सावधानी से जांच हो रही है...',
    clearAll: 'साफ़ करें',
    languageLabel: 'उत्तर की भाषा',
    largePrintLabel: 'बड़े अक्षर',
    historyOffLabel: 'निजी मोड (कुछ सेव नहीं होगा)',
    historyOnLabel: 'इस डिवाइस पर सेव करें',
    deleteMyData: 'मेरा डेटा मिटाएं',
    dataDeletedMsg: 'इस डिवाइस से सभी सेव किए गए परिणाम और डेटा मिटा दिए गए हैं।',
    riskMeterLabel: 'जोखिम स्कोर',
    confidenceLabel: 'भरोसा स्तर',
    whyWeThinkThis: 'हमें ऐसा क्यों लगता है',
    highlightedInputTitle: 'आपके संदेश में मिले संदिग्ध हिस्से',
    whatToDoTitle: 'अब मुझे क्या करना चाहिए?',
    whatNotToDoTitle: 'क्या न करें',
    reportToTitle: 'शिकायत कहां करें',
    uncertaintiesTitle: 'क्या सत्यापित नहीं हो सका',
    safeSignalsTitle: 'सामान्य दिखने वाले संकेत',
    urlCheckTitle: 'लिंक सुरक्षा जांच',
    factCheckTitle: 'तथ्य-जांच (Fact-Check)',
    copyFamilyWarning: 'परिवार/दोस्तों के लिए चेतावनी कॉपी करें',
    copiedWarning: 'चेतावनी कॉपी हो गई — WhatsApp या SMS में पेस्ट करें',
    shareSafeLink: 'सुरक्षित परिणाम लिंक साझा करें',
    copiedShareLink: 'बिना निजी जानकारी वाला लिंक कॉपी हो गया',
    sharedReportBanner:
      'साझा किया गया सुरक्षा सारांश — मूल निजी संदेश, फ़ोन नंबर और स्क्रीनशॉट इसमें शामिल नहीं हैं।',
    backToChecker: 'दूसरा संदेश जांचें',
    analyzingSteps: [
      'संदेश और मुख्य संकेत निकाले जा रहे हैं',
      'लिंक और डोमेन की जांच हो रही है',
      'धोखाधड़ी के लक्षण देखे जा रहे हैं',
      'सरल भाषा में स्पष्टीकरण तैयार हो रहा है',
    ],
    verdictLabels: {
      likely_scam: 'संभावित धोखाधड़ी (Scam)',
      suspicious: 'संदिग्ध — सावधान रहें',
      misinformation: 'संभावित गलत जानकारी / अफवाह',
      unverified: 'असत्यापित दावा',
      likely_safe: 'संभवतः सुरक्षित',
    },
    confidenceLabels: {
      low: 'कम भरोसा',
      medium: 'मध्यम भरोसा',
      high: 'अधिक भरोसा',
    },
  },
};
