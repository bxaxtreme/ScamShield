import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  HelpCircle,
  Link2,
  Share2,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { UiStrings } from '../i18n/strings';
import type { ScamShieldAnalysis, Verdict } from '../types/scamshield';
import {
  buildShareableReport,
  encodeShareableHash,
  formatFamilyWarningText,
} from '../utils/shareReport';
import { HighlightedEvidence } from './HighlightedEvidence';
import { RiskGaugeChart } from './RiskGaugeChart';

interface ResultReportProps {
  analysis: ScamShieldAnalysis;
  strings: UiStrings;
  imageDataUrl?: string | null;
  largePrint: boolean;
}

const VERDICT_THEMES: Record<
  Verdict,
  {
    bannerBg: string;
    bannerBorder: string;
    textColor: string;
    Icon: typeof ShieldAlert;
  }
> = {
  likely_scam: {
    bannerBg: 'bg-[#FEF2F2] dark:bg-red-950/40',
    bannerBorder: 'border-[#FECACA] dark:border-red-900',
    textColor: 'text-[#991B1B] dark:text-red-200',
    Icon: ShieldAlert,
  },
  suspicious: {
    bannerBg: 'bg-[#FFFBEB] dark:bg-amber-950/40',
    bannerBorder: 'border-[#FDE68A] dark:border-amber-900',
    textColor: 'text-[#92400E] dark:text-amber-200',
    Icon: AlertTriangle,
  },
  misinformation: {
    bannerBg: 'bg-[#FFFBEB] dark:bg-amber-950/40',
    bannerBorder: 'border-[#FDE68A] dark:border-amber-900',
    textColor: 'text-[#92400E] dark:text-amber-200',
    Icon: AlertTriangle,
  },
  unverified: {
    bannerBg: 'bg-[#F1F5F9] dark:bg-slate-800/70',
    bannerBorder: 'border-[#CBD5E1] dark:border-slate-700',
    textColor: 'text-[#334155] dark:text-slate-200',
    Icon: HelpCircle,
  },
  likely_safe: {
    bannerBg: 'bg-[#F0FDF4] dark:bg-emerald-950/40',
    bannerBorder: 'border-[#BBF7D0] dark:border-emerald-900',
    textColor: 'text-[#166534] dark:text-emerald-200',
    Icon: ShieldCheck,
  },
};

export function ResultReport({
  analysis,
  strings,
  imageDataUrl,
  largePrint,
}: ResultReportProps) {
  const [whyOpen, setWhyOpen] = useState(true);
  const [expandedFlag, setExpandedFlag] = useState<Record<number, boolean>>({});
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [copiedFamily, setCopiedFamily] = useState(false);
  const [copiedShareUrl, setCopiedShareUrl] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    setCheckedSteps({});
    setExpandedFlag({});
    setCopiedFamily(false);
    setCopiedShareUrl(false);
  }, [analysis]);

  const theme = VERDICT_THEMES[analysis.verdict];
  const VerdictIcon = theme.Icon;
  const verdictLabel = strings.verdictLabels[analysis.verdict];
  const confidenceLabel = strings.confidenceLabels[analysis.confidence];
  const bodySize = largePrint
    ? 'text-lg leading-relaxed'
    : 'text-base leading-relaxed';

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  const handleCopyWarning = async () => {
    setRippleKey((k) => k + 1);
    try {
      const text = formatFamilyWarningText(analysis);
      await navigator.clipboard.writeText(text);
      setCopiedFamily(true);
      triggerToast(strings.copiedWarning);
      setTimeout(() => setCopiedFamily(false), 3000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleCopyShareLink = async () => {
    try {
      const safeReport = buildShareableReport(analysis);
      const hash = encodeShareableHash(safeReport);
      const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareUrl(true);
      triggerToast(strings.copiedShareLink);
      setTimeout(() => setCopiedShareUrl(false), 3000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const toggleStep = (index: number) => {
    setCheckedSteps((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const toggleFlag = (index: number) => {
    setExpandedFlag((prev) => ({
      ...prev,
      [index]: prev[index] === undefined ? false : !prev[index],
    }));
  };

  return (
    <article
      aria-live="polite"
      className="relative rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-sm space-y-6"
    >
      {/* Slide-in Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            role="status"
            initial={reducedMotion ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, x: 24 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-20 right-5 z-40 rounded-xl border border-[#BBF7D0] dark:border-emerald-800 bg-[#111827] dark:bg-slate-800 px-4 py-3 text-sm font-semibold text-white shadow-lg"
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Color-Coded Verdict Banner + Recharts Circular Gauge */}
      <div
        className={`rounded-xl border ${theme.bannerBorder} ${theme.bannerBg} p-5 sm:p-6 space-y-4`}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <motion.div
            initial={reducedMotion ? false : { scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 320, damping: 20 }
            }
            className="flex items-start gap-3.5"
          >
            <VerdictIcon
              className={`h-8 w-8 shrink-0 mt-0.5 ${theme.textColor}`}
              aria-hidden="true"
            />
            <div>
              <h2
                className={`font-display font-bold tracking-tight ${theme.textColor} ${
                  largePrint ? 'text-3xl' : 'text-2xl sm:text-3xl'
                }`}
              >
                {verdictLabel}
              </h2>
              <p className="mt-1 text-sm text-[#4B5563] dark:text-slate-300">
                <span>{confidenceLabel}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono-nums">
                  {(analysis.processingTimeMs / 1000).toFixed(1)}s
                </span>
                {analysis.piiRedactedCount > 0 && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>
                      {analysis.piiRedactedCount} private detail
                      {analysis.piiRedactedCount === 1 ? '' : 's'} redacted
                    </span>
                  </>
                )}
              </p>
            </div>
          </motion.div>

          {/* Recharts Graphical Circular Risk Gauge */}
          <div className="flex flex-col items-start sm:items-end shrink-0">
            <RiskGaugeChart
              score={analysis.risk_score}
              label={strings.riskMeterLabel}
            />
          </div>
        </div>

        {/* 2-3 Sentence Plain Summary */}
        <p
          className={`font-medium text-[#111827] dark:text-slate-100 ${
            largePrint ? 'text-xl leading-relaxed' : 'text-lg leading-relaxed'
          }`}
        >
          {analysis.summary}
        </p>
      </div>

      {/* Share & Family Warning Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleCopyWarning}
          className="relative overflow-hidden min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#111827] dark:bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1F2937] dark:hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap"
        >
          {rippleKey > 0 && !reducedMotion && (
            <motion.span
              key={rippleKey}
              initial={{ scale: 0, opacity: 0.45 }}
              animate={{ scale: 3.5, opacity: 0 }}
              transition={{ duration: 0.5 }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full bg-white/30"
            />
          )}
          {copiedFamily ? (
            <Check className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {copiedFamily ? strings.copiedWarning : strings.copyFamilyWarning}
          </span>
        </button>

        <button
          type="button"
          onClick={handleCopyShareLink}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[#D6D0C4] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-[#111827] dark:text-slate-100 hover:bg-[#F2EFE9] dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
        >
          {copiedShareUrl ? (
            <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
          ) : (
            <Share2 className="h-4 w-4" aria-hidden="true" />
          )}
          <span>
            {copiedShareUrl ? strings.copiedShareLink : strings.shareSafeLink}
          </span>
        </button>
      </div>

      {/* Highlighted Text / Annotated Screenshot */}
      <HighlightedEvidence
        title={strings.highlightedInputTitle}
        extractedText={analysis.extractedText}
        redFlags={analysis.red_flags}
        ruleSignals={analysis.ruleSignals}
        imageDataUrl={imageDataUrl}
        boundingBoxes={analysis.boundingBoxes}
        largePrint={largePrint}
      />

      {/* Expandable "Why we think this" Section */}
      <section className="border-t border-[#E2DDD3] dark:border-slate-800 pt-6">
        <button
          type="button"
          onClick={() => setWhyOpen((o) => !o)}
          aria-expanded={whyOpen}
          className="flex w-full min-h-[44px] items-center justify-between text-left cursor-pointer"
        >
          <h3
            className={`font-display font-bold text-[#111827] dark:text-slate-100 ${
              largePrint ? 'text-2xl' : 'text-xl'
            }`}
          >
            {strings.whyWeThinkThis} ({analysis.red_flags.length})
          </h3>
          {whyOpen ? (
            <ChevronUp className="h-5 w-5 text-[#4B5563] dark:text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-5 w-5 text-[#4B5563] dark:text-slate-400" aria-hidden="true" />
          )}
        </button>

        {whyOpen && (
          <div className="mt-4 space-y-4">
            {analysis.red_flags.length > 0 ? (
              <ul className="space-y-3">
                {analysis.red_flags.map((rf, idx) => {
                  const isFlagExpanded = expandedFlag[idx] !== false;
                  return (
                    <motion.li
                      key={`${rf.flag}-${idx}`}
                      initial={reducedMotion ? false : { opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={
                        reducedMotion
                          ? { duration: 0 }
                          : { duration: 0.28, delay: idx * 0.08 }
                      }
                      className="rounded-xl border border-[#E2DDD3] dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-950 p-4"
                    >
                      <button
                        type="button"
                        aria-expanded={isFlagExpanded}
                        onClick={() => toggleFlag(idx)}
                        className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <p
                          className={`font-semibold text-[#111827] dark:text-slate-100 ${
                            largePrint ? 'text-lg' : 'text-base'
                          }`}
                        >
                          {idx + 1}. {rf.flag}
                        </p>
                        {isFlagExpanded ? (
                          <ChevronUp className="h-4 w-4 shrink-0 text-[#6B7280]" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-4 w-4 shrink-0 text-[#6B7280]" aria-hidden="true" />
                        )}
                      </button>

                      <div
                        className={`grid transition-[grid-template-rows,opacity] duration-200 ${
                          isFlagExpanded
                            ? 'grid-rows-[1fr] opacity-100 mt-2'
                            : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden space-y-2">
                          <p
                            className={`text-[#374151] dark:text-slate-300 ${bodySize}`}
                          >
                            {rf.explanation}
                          </p>
                          {rf.evidence && (
                            <p className="rounded-lg border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-[#7F1D1D] dark:text-red-300 break-words">
                              <span className="font-semibold text-[#4B5563] dark:text-slate-400">
                                Evidence:{' '}
                              </span>
                              &ldquo;{rf.evidence}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
            ) : (
              <p className={`text-[#4B5563] dark:text-slate-300 ${bodySize}`}>
                No strong scam red flags were detected in this input.
              </p>
            )}

            {/* Safe Signals */}
            {analysis.safe_signals.length > 0 && (
              <div className="rounded-xl border border-[#BBF7D0] dark:border-emerald-900 bg-[#F0FDF4] dark:bg-emerald-950/30 p-4">
                <h4 className="font-display font-semibold text-[#166534] dark:text-emerald-300 text-base mb-2">
                  {strings.safeSignalsTitle}
                </h4>
                <ul className="space-y-1.5">
                  {analysis.safe_signals.map((sig, i) => (
                    <li
                      key={i}
                      className={`flex items-start gap-2 text-[#14532D] dark:text-emerald-200 ${bodySize}`}
                    >
                      <CheckCircle2
                        className="h-5 w-5 shrink-0 mt-1 text-[#16A34A]"
                        aria-hidden="true"
                      />
                      <span>{sig}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* URL Safety Breakdown */}
            {analysis.urlReports.length > 0 && (
              <div className="rounded-xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
                <h4 className="font-display font-semibold text-[#111827] dark:text-slate-100 flex items-center gap-2 text-base">
                  <Link2 className="h-4 w-4 text-[#1D4ED8] dark:text-blue-400" aria-hidden="true" />
                  <span>{strings.urlCheckTitle}</span>
                </h4>
                {analysis.urlReports.map((urlRep, idx) => (
                  <div
                    key={`${urlRep.originalUrl}-${idx}`}
                    className="border-t border-[#E2DDD3] dark:border-slate-800 pt-3 first:border-t-0 first:pt-0 space-y-1.5 text-sm"
                  >
                    <p className="font-mono-nums text-[#111827] dark:text-slate-100 break-all">
                      <span className="font-semibold">Domain:</span>{' '}
                      {urlRep.hostname || urlRep.originalUrl}
                      {urlRep.domainAgeDays !== null && (
                        <span className="text-[#4B5563] dark:text-slate-400">
                          {' '}
                          · Registered {urlRep.domainAgeDays} days ago (
                          {urlRep.domainCreatedAt})
                        </span>
                      )}
                    </p>
                    {urlRep.redirectChain.length > 1 && (
                      <p className="font-mono-nums text-xs text-[#4B5563] dark:text-slate-400 break-all">
                        Redirects: {urlRep.redirectChain.join(' → ')}
                      </p>
                    )}
                    {urlRep.riskNotes.length > 0 ? (
                      <ul className="list-disc pl-5 text-[#991B1B] dark:text-red-300 space-y-1">
                        {urlRep.riskNotes.map((note, nIdx) => (
                          <li key={nIdx}>{note}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[#166534] dark:text-emerald-300">
                        No structural link anomalies detected.
                      </p>
                    )}
                    {urlRep.fetchError && (
                      <p className="rounded-lg border border-[#FDE68A] dark:border-amber-900 bg-[#FFFBEB] dark:bg-amber-950/40 px-3 py-2 text-xs font-medium text-[#92400E] dark:text-amber-200">
                        {urlRep.fetchError}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Misinformation / Fact Check Sources */}
            {analysis.misinformationReport && (
              <div className="rounded-xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-2.5">
                <h4 className="font-display font-semibold text-[#111827] dark:text-slate-100 text-base">
                  {strings.factCheckTitle}
                </h4>
                <p className={`text-[#374151] dark:text-slate-300 ${bodySize}`}>
                  {analysis.misinformationReport.assessment}
                </p>
                {analysis.misinformationReport.sources.length > 0 && (
                  <ul className="space-y-1.5 pt-1">
                    {analysis.misinformationReport.sources.map((src, sIdx) => (
                      <li key={sIdx}>
                        <a
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] dark:text-blue-400 hover:underline"
                        >
                          <span>{src.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* "What should I do now?" Interactive Checklist + "What not to do" slide-in */}
      <section className="border-t border-[#E2DDD3] dark:border-slate-800 pt-6 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-[#E2DDD3] dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-950 p-5">
          <h3
            className={`font-display font-bold text-[#111827] dark:text-slate-100 mb-3 ${
              largePrint ? 'text-xl' : 'text-lg'
            }`}
          >
            {strings.whatToDoTitle}
          </h3>
          <ul className="space-y-2.5">
            {analysis.what_to_do.map((step, idx) => {
              const checked = Boolean(checkedSteps[idx]);
              return (
                <li key={idx}>
                  <label
                    className={`flex min-h-[44px] items-start gap-3 rounded-lg bg-white dark:bg-slate-900 border px-3.5 py-2.5 cursor-pointer transition-all ${
                      checked
                        ? 'border-[#16A34A] dark:border-emerald-700 scale-[0.99]'
                        : 'border-[#E2DDD3] dark:border-slate-800 hover:border-[#1D4ED8]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStep(idx)}
                      className="mt-1 h-5 w-5 shrink-0 accent-[#1D4ED8] cursor-pointer"
                    />
                    <span
                      className={`${bodySize} transition-colors ${
                        checked
                          ? 'line-through text-[#6B7280] dark:text-slate-500'
                          : 'text-[#111827] dark:text-slate-100'
                      }`}
                    >
                      {step}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="space-y-5">
          <div className="rounded-xl border border-[#FECACA] dark:border-red-900 bg-[#FEF2F2]/60 dark:bg-red-950/30 p-5">
            <h3
              className={`font-display font-bold text-[#991B1B] dark:text-red-300 mb-3 ${
                largePrint ? 'text-xl' : 'text-lg'
              }`}
            >
              {strings.whatNotToDoTitle}
            </h3>
            <ul className="space-y-2.5">
              {analysis.what_not_to_do.map((item, idx) => (
                <motion.li
                  key={idx}
                  initial={reducedMotion ? false : { opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0 }
                      : { duration: 0.25, delay: idx * 0.07 }
                  }
                  className={`flex items-start gap-2.5 text-[#7F1D1D] dark:text-red-200 ${bodySize}`}
                >
                  <XCircle
                    className="h-5 w-5 shrink-0 mt-1 text-[#DC2626]"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </motion.li>
              ))}
            </ul>
          </div>

          {analysis.report_to.length > 0 && (
            <div className="rounded-xl border border-[#E2DDD3] dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-950 p-5">
              <h3
                className={`font-display font-bold text-[#111827] dark:text-slate-100 mb-2 ${
                  largePrint ? 'text-xl' : 'text-lg'
                }`}
              >
                {strings.reportToTitle}
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-[#374151] dark:text-slate-300">
                {analysis.report_to.map((dest, idx) => (
                  <li key={idx} className={bodySize}>
                    {dest}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Uncertainties & Mandatory Disclaimer */}
      <footer className="border-t border-[#E2DDD3] dark:border-slate-800 pt-5 space-y-3">
        {analysis.uncertainties.length > 0 && (
          <div>
            <h4 className="font-display text-sm font-semibold text-[#4B5563] dark:text-slate-400">
              {strings.uncertaintiesTitle}
            </h4>
            <ul className="mt-1 list-disc pl-5 text-sm text-[#4B5563] dark:text-slate-400 space-y-1">
              {analysis.uncertainties.map((u, idx) => (
                <li key={idx}>{u}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-sm font-medium text-[#4B5563] dark:text-slate-400 pt-1">
          {analysis.disclaimer}
        </p>
      </footer>
    </article>
  );
}
