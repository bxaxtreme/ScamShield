import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { BoundingBox, RedFlag, RuleSignal } from '../types/scamshield';

interface HighlightedEvidenceProps {
  title: string;
  extractedText: string;
  redFlags: RedFlag[];
  ruleSignals: RuleSignal[];
  imageDataUrl?: string | null;
  boundingBoxes: BoundingBox[];
  largePrint: boolean;
}

interface TextSpan {
  text: string;
  reason?: string;
}

function buildHighlightedSpans(
  sourceText: string,
  redFlags: RedFlag[],
  ruleSignals: RuleSignal[]
): TextSpan[] {
  if (!sourceText) return [];

  const needles: Array<{ phrase: string; reason: string }> = [];
  for (const rf of redFlags) {
    if (rf.evidence && rf.evidence.length >= 4 && rf.evidence.length <= 160) {
      needles.push({ phrase: rf.evidence, reason: `${rf.flag}: ${rf.explanation}` });
    }
  }
  for (const rs of ruleSignals) {
    if (rs.matchedText && rs.matchedText.length >= 3) {
      needles.push({ phrase: rs.matchedText, reason: `${rs.title}: ${rs.description}` });
    }
  }

  if (needles.length === 0) {
    return [{ text: sourceText }];
  }

  const matches: Array<{ start: number; end: number; reason: string }> = [];
  const lowerSource = sourceText.toLowerCase();

  for (const n of needles) {
    const target = n.phrase.trim().toLowerCase();
    if (!target) continue;
    let from = 0;
    while (from < lowerSource.length) {
      const idx = lowerSource.indexOf(target, from);
      if (idx === -1) break;
      const end = idx + target.length;
      const overlaps = matches.some((m) => !(end <= m.start || idx >= m.end));
      if (!overlaps) {
        matches.push({ start: idx, end, reason: n.reason });
      }
      from = end;
    }
  }

  matches.sort((a, b) => a.start - b.start);

  const spans: TextSpan[] = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start > cursor) {
      spans.push({ text: sourceText.slice(cursor, m.start) });
    }
    spans.push({ text: sourceText.slice(m.start, m.end), reason: m.reason });
    cursor = m.end;
  }
  if (cursor < sourceText.length) {
    spans.push({ text: sourceText.slice(cursor) });
  }

  return spans;
}

export function HighlightedEvidence({
  title,
  extractedText,
  redFlags,
  ruleSignals,
  imageDataUrl,
  boundingBoxes,
  largePrint,
}: HighlightedEvidenceProps) {
  const [selectedBoxIdx, setSelectedBoxIdx] = useState<number | null>(
    boundingBoxes.length > 0 ? 0 : null
  );
  const [activeNote, setActiveNote] = useState<string | null>(null);
  const reducedMotion = useReducedMotion();

  const spans = useMemo(
    () => buildHighlightedSpans(extractedText, redFlags, ruleSignals),
    [extractedText, redFlags, ruleSignals]
  );

  const hasText = extractedText.trim().length > 0;
  const hasImage = Boolean(imageDataUrl);
  if (!hasText && !hasImage) return null;

  let highlightOrder = 0;

  return (
    <section
      aria-label={title}
      className="border-t border-[#E2DDD3] dark:border-slate-800 pt-6"
    >
      <h3
        className={`font-display font-semibold text-[#111827] dark:text-slate-100 mb-3 ${
          largePrint ? 'text-xl' : 'text-lg'
        }`}
      >
        {title}
      </h3>

      <div className={`grid gap-6 ${hasImage && hasText ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
        {hasImage && imageDataUrl && (
          <div className="space-y-3">
            <div className="relative inline-block w-full overflow-hidden rounded-xl border border-[#E2DDD3] dark:border-slate-700 bg-[#F2EFE9] dark:bg-slate-950">
              <img
                src={imageDataUrl}
                alt="Uploaded screenshot with highlighted suspicious regions"
                referrerPolicy="no-referrer"
                className="block w-full h-auto"
              />
              {boundingBoxes.map((box, idx) => {
                const [ymin, xmin, ymax, xmax] = box.box_2d;
                const top = `${(ymin / 1000) * 100}%`;
                const left = `${(xmin / 1000) * 100}%`;
                const height = `${Math.max(2, ((ymax - ymin) / 1000) * 100)}%`;
                const width = `${Math.max(2, ((xmax - xmin) / 1000) * 100)}%`;
                const isSelected = selectedBoxIdx === idx;
                const borderColor =
                  box.severity === 'high' ? 'border-[#B91C1C]' : 'border-[#B45309]';
                const fillBg =
                  box.severity === 'high' ? 'bg-[#B91C1C]/15' : 'bg-[#B45309]/15';
                const tagBg =
                  box.severity === 'high' ? 'bg-[#B91C1C]' : 'bg-[#B45309]';

                return (
                  <motion.button
                    key={`${box.label}-${idx}`}
                    type="button"
                    initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
                    animate={{ opacity: isSelected ? 1 : 0.88, scale: 1 }}
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { duration: 0.25, delay: idx * 0.1 }
                    }
                    onClick={() => setSelectedBoxIdx(idx)}
                    aria-label={`Region ${idx + 1}: ${box.label}`}
                    style={{ top, left, width, height }}
                    className={`absolute border-2 ${borderColor} ${fillBg} ${
                      isSelected ? 'ring-2 ring-white shadow-md' : 'hover:opacity-100'
                    } cursor-pointer text-left`}
                  >
                    <span
                      className={`absolute -top-6 left-0 px-1.5 py-0.5 text-xs font-bold text-white rounded ${tagBg} whitespace-nowrap`}
                    >
                      {idx + 1}. {box.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {boundingBoxes.length > 0 && (
              <div className="rounded-xl border border-[#E2DDD3] dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-950 p-4 space-y-2">
                {boundingBoxes.map((box, idx) => (
                  <button
                    key={`legend-${idx}`}
                    type="button"
                    onClick={() => setSelectedBoxIdx(idx)}
                    className={`w-full text-left rounded-lg px-3 py-2 transition-colors cursor-pointer ${
                      selectedBoxIdx === idx
                        ? 'bg-white dark:bg-slate-900 border border-[#E2DDD3] dark:border-slate-700'
                        : 'hover:bg-white/60 dark:hover:bg-slate-900/60'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#111827] dark:text-slate-100">
                      {idx + 1}. {box.label}
                    </p>
                    <p
                      className={`text-[#4B5563] dark:text-slate-300 mt-0.5 ${
                        largePrint ? 'text-base' : 'text-sm'
                      }`}
                    >
                      {box.reason}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {hasText && (
          <div className="space-y-2">
            <div
              className={`rounded-xl border border-[#E2DDD3] dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-950 p-4 leading-relaxed text-[#1F2937] dark:text-slate-100 whitespace-pre-wrap break-words ${
                largePrint ? 'text-lg' : 'text-base'
              }`}
            >
              {spans.map((span, idx) => {
                if (!span.reason) return <span key={idx}>{span.text}</span>;
                const delayMs = highlightOrder * 100;
                highlightOrder += 1;
                return (
                  <button
                    key={idx}
                    type="button"
                    style={
                      reducedMotion
                        ? undefined
                        : { animationDelay: `${delayMs}ms` }
                    }
                    onClick={() =>
                      setActiveNote(
                        activeNote === span.reason ? null : span.reason ?? null
                      )
                    }
                    title={span.reason}
                    className="evidence-chip-anim inline rounded bg-[#FEE2E2] dark:bg-red-950/80 px-1 py-0.5 font-medium text-[#991B1B] dark:text-red-200 underline decoration-[#B91C1C] dark:decoration-red-400 decoration-2 underline-offset-2 hover:bg-[#FECACA] dark:hover:bg-red-900 cursor-pointer text-left"
                  >
                    {span.text}
                  </button>
                );
              })}
            </div>
            {activeNote && (
              <p className="rounded-lg border border-[#FECACA] dark:border-red-900 bg-[#FEF2F2] dark:bg-red-950/50 px-3.5 py-2.5 text-sm text-[#7F1D1D] dark:text-red-200">
                {activeNote}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
