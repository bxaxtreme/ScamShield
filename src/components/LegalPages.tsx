import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import type { SupportedLanguage } from '../types/scamshield';

export type LegalPageKind = 'privacy-policy' | 'terms-of-service';

interface LegalPageViewProps {
  kind: LegalPageKind;
  uiLanguage: SupportedLanguage;
  largePrint: boolean;
  onBack: () => void;
  onSwitchLegalPage: (kind: LegalPageKind) => void;
}

export function LegalPageView({
  kind,
  uiLanguage,
  largePrint,
  onBack,
  onSwitchLegalPage,
}: LegalPageViewProps) {
  const isHi = uiLanguage === 'hi';
  const isPrivacy = kind === 'privacy-policy';
  const bodyClass = largePrint
    ? 'text-lg leading-relaxed'
    : 'text-base leading-relaxed';

  const privacySections = isHi
    ? [
        {
          heading: '1. हम कौन-सा डेटा एकत्र नहीं करते',
          text: 'ScamShield डिफ़ॉल्ट रूप से आपके द्वारा जांचे गए संदेश, वेब लिंक या स्क्रीनशॉट अपने सर्वर पर सेव नहीं करता। हर जांच केवल अस्थायी मेमोरी में होती है और परिणाम भेजने के तुरंत बाद साफ़ कर दी जाती है।',
        },
        {
          heading: '2. निजी जानकारी को अपने आप छुपाना (PII Redaction)',
          text: 'बाहरी विश्लेषण से पहले फ़ोन नंबर, बैंक कार्ड के अंक और ईमेल यूज़रनेम जैसे निजी विवरण अपने आप हटा दिए जाते हैं या मास्क कर दिए जाते हैं।',
        },
        {
          heading: '3. डिवाइस पर वैकल्पिक इतिहास और डेटा हटाना',
          text: 'यदि आप स्वयं "इस डिवाइस पर सेव करें" चुनते हैं, तो पिछली जांच केवल आपके ब्राउज़र के localStorage में रहती है। आप कभी भी "मेरा डेटा मिटाएं" दबाकर इसे तुरंत हटा सकते हैं।',
        },
        {
          heading: '4. सुरक्षित लिंक जांच और कुकीज़',
          text: 'हम विज्ञापन ट्रैकर या थर्ड-पार्टी मार्केटिंग कुकीज़ का उपयोग नहीं करते। लिंक सुरक्षा जांच सुरक्षित, स्क्रिप्ट-मुक्त तरीके से की जाती है।',
        },
      ]
    : [
        {
          heading: '1. Zero Default Server Storage',
          text: 'ScamShield does not store the messages, links, or screenshots you submit on any server database by default. Every check runs strictly in temporary memory and is discarded right after returning your safety summary.',
        },
        {
          heading: '2. Automatic Privacy Redaction',
          text: 'Before any external AI or search lookup runs, personal phone numbers, payment card digits, national ID patterns, and email usernames are automatically masked.',
        },
        {
          heading: '3. Optional Device History & One-Click Erasure',
          text: 'History is turned off by default. If you explicitly choose to save checks on your device, they stay only inside your browser localStorage and can be erased immediately using "Delete My Data".',
        },
        {
          heading: '4. No Ad Trackers & Safe Link Inspection',
          text: 'ScamShield does not load advertising pixels or behavioral trackers. Shared result links contain only the summary verdict and safety steps—never your original text, phone numbers, or screenshots.',
        },
      ];

  const termsSections = isHi
    ? [
        {
          heading: '1. सेवा का उद्देश्य',
          text: 'ScamShield एक नि:शुल्क डिजिटल सुरक्षा मार्गदर्शन उपकरण है जो उपयोगकर्ताओं को संदिग्ध संदेशों, लिंक और स्क्रीनशॉट में धोखाधड़ी या गलत जानकारी के संकेतों को पहचानने में मदद करता है।',
        },
        {
          heading: '2. कानूनी या वित्तीय सलाह नहीं',
          text: 'यहाँ दिखाए गए सभी परिणाम और जोखिम स्कोर केवल जानकारी और मार्गदर्शन के लिए हैं। यह कोई कानूनी, बैंकिंग या वित्तीय सलाह नहीं है, और कोई भी स्वचालित प्रणाली 100% गारंटी नहीं दे सकती।',
        },
        {
          heading: '3. उपयोगकर्ता की जिम्मेदारी',
          text: 'पैसा भेजने, OTP साझा करने या किसी कानूनी निर्णय से पहले हमेशा अपने बैंक, सरकारी पोर्टल या विश्वसनीय आधिकारिक स्रोत से सीधे पुष्टि करें। कृपया सिस्टम का दुरुपयोग या स्पैम न करें।',
        },
        {
          heading: '4. सेवा की उपलब्धता',
          text: 'बाहरी वेबसाइट लिंक कभी-कभी नेटवर्क या ब्लॉक होने के कारण लाइव नहीं खुल पाते। ऐसी स्थिति में ScamShield उपलब्ध संरचनात्मक संकेतों के आधार पर सर्वोत्तम सुरक्षा जानकारी दिखाता है।',
        },
      ]
    : [
        {
          heading: '1. Purpose of ScamShield',
          text: 'ScamShield is a plain-language digital safety helper designed to assist individuals and families in spotting common scam, phishing, and misinformation patterns across messages, links, and screenshots.',
        },
        {
          heading: '2. Guidance Only — Not Legal or Financial Advice',
          text: 'All verdicts, risk scores, and action checklists are provided for informational guidance only. They do not constitute legal, banking, or financial advice, and no automated tool can guarantee 100% accuracy.',
        },
        {
          heading: '3. User Verification & Fair Use',
          text: 'Always verify urgent financial or account notices directly through your bank’s official app or the phone number printed on your card. Automated abuse, excessive scraping, or submitting illegal content is prohibited.',
        },
        {
          heading: '4. External Links & Availability',
          text: 'Some third-party websites may block or time out during safe link inspection. ScamShield inspects links without executing scripts and clearly notes whenever live page details could not be retrieved.',
        },
      ];

  const sections = isPrivacy ? privacySections : termsSections;
  const title = isPrivacy
    ? isHi
      ? 'गोपनीयता नीति (Privacy Policy)'
      : 'Privacy Policy'
    : isHi
    ? 'सेवा की शर्तें (Terms of Service)'
    : 'Terms of Service';

  return (
    <div className="mx-auto max-w-4xl py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#D6D0C4] dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-[#111827] dark:text-slate-100 hover:bg-[#F2EFE9] dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{isHi ? 'ScamShield पर वापस जाएं' : 'Back to ScamShield'}</span>
        </button>

        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSwitchLegalPage('privacy-policy')}
            className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
              isPrivacy
                ? 'bg-[#1D4ED8] text-white'
                : 'border border-[#D6D0C4] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#374151] dark:text-slate-200'
            }`}
          >
            {isHi ? 'गोपनीयता नीति' : 'Privacy Policy'}
          </button>
          <button
            type="button"
            onClick={() => onSwitchLegalPage('terms-of-service')}
            className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
              !isPrivacy
                ? 'bg-[#1D4ED8] text-white'
                : 'border border-[#D6D0C4] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#374151] dark:text-slate-200'
            }`}
          >
            {isHi ? 'सेवा की शर्तें' : 'Terms of Service'}
          </button>
        </div>
      </div>

      <article className="rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 space-y-6">
        <div className="flex items-start gap-3 border-b border-[#E2DDD3] dark:border-slate-800 pb-5">
          {isPrivacy ? (
            <ShieldCheck className="h-7 w-7 text-[#1D4ED8] dark:text-blue-400 shrink-0 mt-1" aria-hidden="true" />
          ) : (
            <FileText className="h-7 w-7 text-[#1D4ED8] dark:text-blue-400 shrink-0 mt-1" aria-hidden="true" />
          )}
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#111827] dark:text-slate-50">
              {title}
            </h1>
            <p className="mt-1 text-sm text-[#6B7280] dark:text-slate-400">
              {isHi
                ? 'अंतिम अद्यतन: नवंबर 2026 · अंग्रेजी और हिंदी में उपलब्ध'
                : 'Last updated: November 2026 · Plain-language summary'}
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {sections.map((sec) => (
            <section key={sec.heading} className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-slate-100">
                {sec.heading}
              </h2>
              <p className={`text-[#374151] dark:text-slate-300 ${bodyClass}`}>
                {sec.text}
              </p>
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}

export function LegalPoliciesSection({
  uiLanguage,
  largePrint,
  onOpenLegalPage,
}: {
  uiLanguage: SupportedLanguage;
  largePrint: boolean;
  onOpenLegalPage: (kind: LegalPageKind) => void;
}) {
  const isHi = uiLanguage === 'hi';
  const bodyClass = largePrint ? 'text-base leading-relaxed' : 'text-sm leading-relaxed';

  return (
    <section
      id="policies"
      aria-labelledby="policies-heading"
      className="grid gap-6 md:grid-cols-2"
    >
      <div className="rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#1D4ED8] dark:text-blue-400" aria-hidden="true" />
          <h2
            id="policies-heading"
            className="font-display text-xl font-bold text-[#111827] dark:text-slate-100"
          >
            {isHi ? 'गोपनीयता नीति' : 'Privacy Policy'}
          </h2>
        </div>
        <p className={`text-[#4B5563] dark:text-slate-300 ${bodyClass}`}>
          {isHi
            ? 'आपके संदेश और स्क्रीनशॉट डिफ़ॉल्ट रूप से सेव नहीं होते, निजी नंबर अपने आप छुपाए जाते हैं, और कोई विज्ञापन ट्रैकर नहीं है।'
            : 'Messages and screenshots are never stored on our servers by default, private numbers are masked automatically, and zero ad trackers are used.'}
        </p>
        <button
          type="button"
          onClick={() => onOpenLegalPage('privacy-policy')}
          className="min-h-[40px] inline-flex items-center text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer"
        >
          {isHi ? 'पूरी गोपनीयता नीति पढ़ें →' : 'Read full Privacy Policy →'}
        </button>
      </div>

      <div className="rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <FileText className="h-5 w-5 text-[#1D4ED8] dark:text-blue-400" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-[#111827] dark:text-slate-100">
            {isHi ? 'सेवा की शर्तें' : 'Terms of Service'}
          </h2>
        </div>
        <p className={`text-[#4B5563] dark:text-slate-300 ${bodyClass}`}>
          {isHi
            ? 'ScamShield केवल सुरक्षा मार्गदर्शन देता है, कानूनी या वित्तीय सलाह नहीं। महत्वपूर्ण कदम से पहले आधिकारिक स्रोत से पुष्टि करें।'
            : 'ScamShield provides plain-language safety guidance only—not legal or financial advice. Always double-check urgent notices directly with official organizations.'}
        </p>
        <button
          type="button"
          onClick={() => onOpenLegalPage('terms-of-service')}
          className="min-h-[40px] inline-flex items-center text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer"
        >
          {isHi ? 'पूरी सेवा की शर्तें पढ़ें →' : 'Read full Terms of Service →'}
        </button>
      </div>
    </section>
  );
}
