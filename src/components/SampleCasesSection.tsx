import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { TEST_CASES } from '../data/testCases';
import type { SupportedLanguage, TestCase } from '../types/scamshield';

interface SampleCasesSectionProps {
  uiLanguage: SupportedLanguage;
  largePrint: boolean;
  onSelectCase: (testCase: TestCase) => void;
}

type CategoryFilter = 'all' | 'scam' | 'safe' | 'misinformation';

export function SampleCasesSection({
  uiLanguage,
  largePrint,
  onSelectCase,
}: SampleCasesSectionProps) {
  const [filter, setFilter] = useState<CategoryFilter>('all');

  const filtered =
    filter === 'all'
      ? TEST_CASES
      : TEST_CASES.filter((c) => c.category === filter);

  const heading =
    uiLanguage === 'hi'
      ? 'असली जैसे दिखने वाले 15 उदाहरण आज़माएं'
      : 'Try 15 real-world examples';
  const subheading =
    uiLanguage === 'hi'
      ? 'देखें कि ScamShield धोखाधड़ी, सुरक्षित संदेश और गलत अफवाहों की जांच कैसे करता है।'
      : 'Test how ScamShield handles realistic scams, everyday safe messages, and viral misinformation.';

  const tabs: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'all', label: uiLanguage === 'hi' ? 'सभी (15)' : 'All (15)' },
    { id: 'scam', label: uiLanguage === 'hi' ? 'धोखाधड़ी (5)' : 'Scams (5)' },
    { id: 'safe', label: uiLanguage === 'hi' ? 'सुरक्षित (5)' : 'Safe (5)' },
    {
      id: 'misinformation',
      label: uiLanguage === 'hi' ? 'गलत खबर (5)' : 'Misinformation (5)',
    },
  ];

  const categoryText: Record<TestCase['category'], string> = {
    scam: uiLanguage === 'hi' ? 'धोखाधड़ी उदाहरण' : 'Scam test',
    safe: uiLanguage === 'hi' ? 'सुरक्षित उदाहरण' : 'Safe test',
    misinformation: uiLanguage === 'hi' ? 'अफवाह उदाहरण' : 'Misinformation test',
  };

  return (
    <section
      id="examples"
      aria-labelledby="examples-heading"
      className="border-t border-[#E2DDD3] dark:border-slate-800 pt-12 space-y-6"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl" data-anim="fade-up">
          <h2
            id="examples-heading"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-slate-50"
          >
            {heading}
          </h2>
          <p
            className={`mt-2 text-[#4B5563] dark:text-slate-300 ${
              largePrint ? 'text-lg' : 'text-base'
            }`}
          >
            {subheading}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter example cases"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[#E2DDD3] dark:border-slate-800 bg-[#F2EFE9] dark:bg-slate-900 p-1"
        >
          {tabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-[#111827] dark:text-slate-50 shadow-sm'
                    : 'text-[#4B5563] dark:text-slate-400 hover:text-[#111827] dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((tc) => (
          <div
            key={tc.id}
            className="flex flex-col justify-between rounded-xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#6B7280] dark:text-slate-400">
                <span>{categoryText[tc.category]}</span>
                <span aria-hidden="true"> · </span>
                <span>{tc.language === 'hi' ? 'Hindi' : 'English'}</span>
                <span aria-hidden="true"> · </span>
                <span>{tc.inputType === 'url' ? 'Link' : 'Text'}</span>
              </p>
              <h3 className="font-display text-base font-bold text-[#111827] dark:text-slate-100">
                {tc.title}
              </h3>
              <p
                className={`line-clamp-3 text-[#374151] dark:text-slate-300 ${
                  largePrint ? 'text-base' : 'text-sm'
                }`}
              >
                {tc.text ?? tc.url}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#F2EFE9] dark:border-slate-800 pt-3">
              <span className="text-xs text-[#6B7280] dark:text-slate-400 truncate">
                Expected: {tc.expectedVerdict.replace('_', ' ')}
              </span>
              <button
                type="button"
                onClick={() => onSelectCase(tc)}
                className="min-h-[40px] inline-flex items-center gap-1 rounded-lg border border-[#D6D0C4] dark:border-slate-700 px-3 py-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:bg-[#EFF6FF] dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{uiLanguage === 'hi' ? 'जांचें' : 'Test this'}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
