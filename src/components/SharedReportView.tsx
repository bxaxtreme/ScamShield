import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { UI_STRINGS } from '../i18n/strings';
import type { ShareableReport, Verdict } from '../types/scamshield';
import { RiskGaugeChart } from './RiskGaugeChart';

interface SharedReportViewProps {
  report: ShareableReport;
  onBackToChecker: () => void;
}

const ICONS: Record<Verdict, typeof ShieldAlert> = {
  likely_scam: ShieldAlert,
  suspicious: AlertTriangle,
  misinformation: AlertTriangle,
  unverified: HelpCircle,
  likely_safe: ShieldCheck,
};

export function SharedReportView({ report, onBackToChecker }: SharedReportViewProps) {
  const strings = UI_STRINGS[report.language] ?? UI_STRINGS.en;
  const Icon = ICONS[report.verdict];
  const isDanger = report.verdict === 'likely_scam';
  const isSafe = report.verdict === 'likely_safe';

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-6">
      <div className="rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 px-4 py-3 text-sm text-[#334155] dark:text-slate-300">
        {strings.sharedReportBanner}
      </div>

      <article className="rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
        <div
          className={`rounded-xl border p-5 space-y-3 ${
            isDanger
              ? 'border-[#FECACA] dark:border-red-900 bg-[#FEF2F2] dark:bg-red-950/40 text-[#991B1B] dark:text-red-200'
              : isSafe
              ? 'border-[#BBF7D0] dark:border-emerald-900 bg-[#F0FDF4] dark:bg-emerald-950/40 text-[#166534] dark:text-emerald-200'
              : 'border-[#FDE68A] dark:border-amber-900 bg-[#FFFBEB] dark:bg-amber-950/40 text-[#92400E] dark:text-amber-200'
          }`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Icon className="h-7 w-7 shrink-0" aria-hidden="true" />
              <div>
                <h1 className="font-display text-2xl font-bold">
                  {strings.verdictLabels[report.verdict]}
                </h1>
                <p className="text-sm opacity-85">
                  <span>{strings.confidenceLabels[report.confidence]}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono-nums">{report.checkedAt}</span>
                </p>
              </div>
            </div>
            <RiskGaugeChart score={report.risk_score} label={strings.riskMeterLabel} />
          </div>

          <p className="text-base sm:text-lg font-medium text-[#111827] dark:text-slate-100">
            {report.summary}
          </p>
        </div>

        {report.flagTitles.length > 0 && (
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827] dark:text-slate-100 mb-2">
              {strings.whyWeThinkThis}
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-[#374151] dark:text-slate-300">
              {report.flagTitles.map((title, i) => (
                <li key={i}>{title}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827] dark:text-slate-100 mb-2">
              {strings.whatToDoTitle}
            </h2>
            <ul className="space-y-2 text-sm text-[#1F2937] dark:text-slate-200">
              {report.what_to_do.map((step, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-display text-base font-bold text-[#991B1B] dark:text-red-300 mb-2">
              {strings.whatNotToDoTitle}
            </h2>
            <ul className="space-y-2 text-sm text-[#7F1D1D] dark:text-red-200">
              {report.what_not_to_do.map((step, i) => (
                <li key={i} className="flex items-start gap-2">
                  <XCircle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-[#E2DDD3] dark:border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-[#6B7280] dark:text-slate-400">
            {report.language === 'hi'
              ? 'यह केवल सुरक्षा मार्गदर्शन है, कानूनी या वित्तीय सलाह नहीं है।'
              : 'This is guidance, not legal or financial advice.'}
          </p>
          <button
            type="button"
            onClick={onBackToChecker}
            className="min-h-[44px] rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
          >
            {strings.backToChecker}
          </button>
        </div>
      </article>
    </div>
  );
}
