import { Trash2 } from 'lucide-react';
import type { UiStrings } from '../i18n/strings';
import type { HistoryEntry, SupportedLanguage } from '../types/scamshield';

interface HowItWorksAndPrivacyProps {
  uiLanguage: SupportedLanguage;
  strings: UiStrings;
  largePrint: boolean;
  history: HistoryEntry[];
  onLoadHistoryEntry: (entry: HistoryEntry) => void;
  onDeleteAllData: () => void;
}

export function HowItWorksAndPrivacy({
  uiLanguage,
  strings,
  largePrint,
  history,
  onLoadHistoryEntry,
  onDeleteAllData,
}: HowItWorksAndPrivacyProps) {
  return (
    <section
      id="privacy"
      aria-labelledby="privacy-heading"
      className="rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="max-w-2xl space-y-2">
          <h2
            id="privacy-heading"
            className="font-display text-2xl font-bold text-[#111827] dark:text-slate-50"
          >
            {uiLanguage === 'hi'
              ? 'आपकी गोपनीयता और सुरक्षा'
              : 'Your privacy & safety'}
          </h2>
          <p
            className={`text-[#374151] dark:text-slate-300 ${
              largePrint
                ? 'text-lg leading-relaxed'
                : 'text-base leading-relaxed'
            }`}
          >
            {uiLanguage === 'hi'
              ? 'ScamShield डिफ़ॉल्ट रूप से आपके संदेश, लिंक या स्क्रीनशॉट सर्वर पर सेव नहीं करता। विश्लेषण अस्थायी मेमोरी में होता है, और फ़ोन नंबर, ईमेल या कार्ड नंबर बाहर भेजने से पहले अपने आप छिपा दिए जाते हैं।'
              : 'By default, ScamShield does not store your messages, links, or screenshots. Every check runs in temporary memory, and personal phone numbers, email usernames, and card digits are redacted before external AI or search checks.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onDeleteAllData}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[#FECACA] dark:border-red-900 bg-[#FEF2F2] dark:bg-red-950/50 px-4 py-2.5 text-sm font-semibold text-[#991B1B] dark:text-red-200 hover:bg-[#FEE2E2] dark:hover:bg-red-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>{strings.deleteMyData}</span>
        </button>
      </div>

      {history.length > 0 && (
        <div className="border-t border-[#E2DDD3] dark:border-slate-800 pt-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-[#111827] dark:text-slate-100">
            {uiLanguage === 'hi'
              ? `इस डिवाइस पर सेव की गई जांच (${history.length})`
              : `Saved checks on this device (${history.length})`}
          </h3>
          <ul className="divide-y divide-[#E2DDD3] dark:divide-slate-800 rounded-xl border border-[#E2DDD3] dark:border-slate-800">
            {history.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onLoadHistoryEntry(item)}
                  className="flex w-full min-h-[48px] items-center justify-between gap-4 px-4 py-3 text-left hover:bg-[#FAF9F6] dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#111827] dark:text-slate-100 truncate">
                      {item.previewSnippet}
                    </p>
                    <p className="text-xs text-[#6B7280] dark:text-slate-400">
                      <span>{strings.verdictLabels[item.analysis.verdict]}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono-nums">
                        {item.analysis.risk_score}/100
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{new Date(item.checkedAt).toLocaleString()}</span>
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 shrink-0">
                    View
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
