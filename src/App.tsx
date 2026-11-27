import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  FileText,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  Moon,
  Shield,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Header } from './components/Header';
import { HowItWorksAndPrivacy } from './components/HowItWorksAndPrivacy';
import {
  AboutScamShieldSection,
  FeaturesAndStatsSection,
  HeroBanner,
  PinnedHowItWorksSection,
  ProblemSection,
  ShowcaseAndMarqueeSection,
  TestimonialsAndFaqSection,
} from './components/LandingSections';
import {
  LegalPoliciesSection,
  LegalPageView,
  type LegalPageKind,
} from './components/LegalPages';
import {
  NavigationChrome,
  PreloaderOverlay,
} from './components/NavigationChrome';
import { ResultReport } from './components/ResultReport';
import { SampleCasesSection } from './components/SampleCasesSection';
import { SharedReportView } from './components/SharedReportView';
import { UI_STRINGS } from './i18n/strings';
import type {
  HistoryEntry,
  LanguagePreference,
  ScamShieldAnalysis,
  ShareableReport,
  SupportedLanguage,
  TestCase,
} from './types/scamshield';
import { resolveAnalyzeEndpoint } from './utils/apiConfig';
import { runClientFallbackAnalysis } from './utils/clientFallbackAnalyzer';
import { generateSampleScamScreenshot } from './utils/sampleScreenshot';
import { observeScrollReveals } from './utils/scrollAnimations';
import { decodeShareableHash } from './utils/shareReport';

type InputTab = 'text' | 'link' | 'screenshot';

const HISTORY_STORAGE_KEY = 'scamshield_optin_history_v1';
const THEME_STORAGE_KEY = 'scamshield_theme_v1';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function App() {
  const [activeTab, setActiveTab] = useState<InputTab>('text');
  const [textInput, setTextInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [imageState, setImageState] = useState<{
    dataUrl: string;
    base64: string;
    mimeType: string;
    fileName: string;
  } | null>(null);

  const [languagePref, setLanguagePref] = useState<LanguagePreference>('auto');
  const [uiLanguage, setUiLanguage] = useState<SupportedLanguage>('en');
  const [largePrint, setLargePrint] = useState(false);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'light';
  });

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [preloaderDone, setPreloaderDone] = useState(false);

  const [saveHistoryOptIn, setSaveHistoryOptIn] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [privacyNoticeMsg, setPrivacyNoticeMsg] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [analyzingStepIdx, setAnalyzingStepIdx] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ScamShieldAnalysis | null>(null);
  const [sharedReport, setSharedReport] = useState<ShareableReport | null>(() =>
    decodeShareableHash(window.location.hash)
  );
  const [activeLegalPage, setActiveLegalPage] = useState<LegalPageKind | null>(() => {
    const hash = window.location.hash;
    if (hash === '#privacy-policy') return 'privacy-policy';
    if (hash === '#terms-of-service') return 'terms-of-service';
    return null;
  });

  const reducedMotion = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const resultAnchorRef = useRef<HTMLDivElement | null>(null);

  const strings = UI_STRINGS[uiLanguage];

  // Apply .dark class to <html> and persist safely
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Attach IntersectionObserver scroll reveals
  useEffect(() => {
    if (sharedReport || activeLegalPage) return;
    return observeScrollReveals(document);
  }, [sharedReport, activeLegalPage, preloaderDone]);

  // Step-by-step progress ticker while analyzing (fast 450ms cadence)
  useEffect(() => {
    if (!loading) {
      setAnalyzingStepIdx(0);
      return;
    }
    const interval = window.setInterval(() => {
      setAnalyzingStepIdx((prev) => (prev < 3 ? prev + 1 : prev));
    }, 450);
    return () => window.clearInterval(interval);
  }, [loading]);

  // Sync hash changes for shareable reports and legal pages
  useEffect(() => {
    const onHashChange = () => {
      const h = window.location.hash;
      setSharedReport(decodeShareableHash(h));
      if (h === '#privacy-policy') {
        setActiveLegalPage('privacy-policy');
      } else if (h === '#terms-of-service') {
        setActiveLegalPage('terms-of-service');
      } else {
        setActiveLegalPage(null);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Load opt-in history only if user explicitly enabled it earlier
  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as HistoryEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSaveHistoryOptIn(true);
          setHistory(parsed.slice(0, 10));
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleLanguageChange = (pref: LanguagePreference) => {
    setLanguagePref(pref);
    if (pref === 'en' || pref === 'hi') {
      setUiLanguage(pref);
    }
  };

  const openLegalPage = (kind: LegalPageKind) => {
    setSharedReport(null);
    setActiveLegalPage(kind);
    window.history.replaceState(null, '', `#${kind}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeSubViews = () => {
    if (sharedReport || activeLegalPage) {
      window.history.replaceState(null, '', window.location.pathname);
      setSharedReport(null);
      setActiveLegalPage(null);
    }
  };

  const handleJumpToChecker = () => {
    closeSubViews();
    setTimeout(() => {
      const el = document.getElementById('checker');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => textAreaRef.current?.focus(), 220);
    }, 30);
  };

  const handleFileSelection = (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);

    const allowed = new Set([
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/gif',
    ]);
    if (!allowed.has(file.type.toLowerCase())) {
      setErrorMsg('Only PNG, JPG, WebP, or GIF image screenshots are allowed.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMsg('That image is larger than 5 MB. Please choose a smaller screenshot.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const base64 = dataUrl.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
      setImageState({
        dataUrl,
        base64,
        mimeType: file.type || 'image/png',
        fileName: file.name,
      });
    };
    reader.onerror = () => {
      setErrorMsg('Could not read the selected image file. Please try another screenshot.');
    };
    reader.readAsDataURL(file);
  };

  const handleLoadSampleScreenshot = () => {
    setErrorMsg(null);
    const sample = generateSampleScamScreenshot();
    setImageState(sample);
  };

  const runAnalysis = useCallback(
    async (overrides?: { text?: string; url?: string; language?: LanguagePreference }) => {
      const targetText = overrides?.text ?? textInput;
      const targetUrl = overrides?.url ?? urlInput;
      const targetLang = overrides?.language ?? languagePref;

      if (!targetText.trim() && !targetUrl.trim() && !imageState) {
        setErrorMsg(
          uiLanguage === 'hi'
            ? 'कृपया जांचने के लिए कोई संदेश, लिंक या स्क्रीनशॉट डालें।'
            : 'Please paste a message, paste a link, or upload a screenshot first.'
        );
        return;
      }

      const { endpoint, needsBackendConfig } = resolveAnalyzeEndpoint();

      setLoading(true);
      setAnalyzingStepIdx(0);
      setErrorMsg(null);
      setPrivacyNoticeMsg(null);

      try {
        let data: ScamShieldAnalysis | null = null;

        if (!needsBackendConfig && endpoint) {
          try {
            const res = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                text: targetText,
                url: targetUrl,
                imageBase64: imageState?.base64,
                imageMimeType: imageState?.mimeType,
                language: targetLang,
                redactPii: true,
              }),
            });

            const rawBody = await res.text();
            let parsed: (ScamShieldAnalysis & { error?: string }) | null = null;
            if (rawBody && rawBody.trim().length > 0) {
              try {
                parsed = JSON.parse(rawBody) as ScamShieldAnalysis & { error?: string };
              } catch {
                parsed = null;
              }
            }

            if (res.ok && parsed && parsed.verdict) {
              data = parsed;
            } else if (res.status === 400 || res.status === 429) {
              throw new Error(
                parsed?.error || 'Please check your input or wait a moment before trying again.'
              );
            }
          } catch (fetchErr) {
            if (
              fetchErr instanceof Error &&
              (fetchErr.message.includes('5 MB') ||
                fetchErr.message.includes('Please') ||
                fetchErr.message.includes('Too many checks'))
            ) {
              throw fetchErr;
            }
            // Fall through to deterministic browser analyzer if server returned empty/non-JSON or failed
          }
        }

        if (!data) {
          if (imageState && !targetText.trim() && !targetUrl.trim()) {
            data = runClientFallbackAnalysis({
              text: `[Screenshot uploaded: ${imageState.fileName}]`,
              url: targetUrl,
              language: targetLang,
              hadBackendIssue: true,
            });
            data.uncertainties.unshift(
              'Currently issues are there reading screenshot text live — it will be fixing soon. Paste any text or link directly for full inspection.'
            );
          } else {
            data = runClientFallbackAnalysis({
              text: targetText,
              url: targetUrl,
              language: targetLang,
              hadBackendIssue: !needsBackendConfig,
            });
          }
        }

        setAnalyzingStepIdx(3);
        setAnalysis(data);
        if (targetLang === 'auto') {
          setUiLanguage(data.responseLanguage);
        }

        if (saveHistoryOptIn) {
          const inputType =
            imageState && (targetText.trim() || targetUrl.trim())
              ? 'combined'
              : imageState
              ? 'screenshot'
              : targetUrl.trim() && !targetText.trim()
              ? 'url'
              : 'text';
          const snippet =
            targetText.trim().slice(0, 72) ||
            targetUrl.trim().slice(0, 72) ||
            imageState?.fileName ||
            'Screenshot check';

          const entry: HistoryEntry = {
            id: `${Date.now()}`,
            checkedAt: new Date().toISOString(),
            inputType,
            previewSnippet: snippet,
            analysis: data,
          };
          setHistory((prev) => {
            const next = [entry, ...prev].slice(0, 10);
            try {
              localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
            } catch {
              // Ignore quota errors
            }
            return next;
          });
        }

        setTimeout(() => {
          resultAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Something went wrong while checking. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    },
    [textInput, urlInput, imageState, languagePref, uiLanguage, saveHistoryOptIn]
  );

  const handleSelectTestCase = (tc: TestCase) => {
    setErrorMsg(null);
    if (tc.inputType === 'url') {
      setActiveTab('link');
      setTextInput('');
      setUrlInput(tc.url ?? '');
      setImageState(null);
      document.getElementById('checker')?.scrollIntoView({ behavior: 'smooth' });
      runAnalysis({ text: '', url: tc.url ?? '', language: languagePref });
    } else {
      setActiveTab('text');
      setTextInput(tc.text ?? '');
      setUrlInput('');
      setImageState(null);
      document.getElementById('checker')?.scrollIntoView({ behavior: 'smooth' });
      runAnalysis({ text: tc.text ?? '', url: '', language: languagePref });
    }
  };

  const handleClearAll = () => {
    setTextInput('');
    setUrlInput('');
    setImageState(null);
    setAnalysis(null);
    setErrorMsg(null);
  };

  const handleToggleHistoryOptIn = (enabled: boolean) => {
    setSaveHistoryOptIn(enabled);
    if (!enabled) {
      try {
        localStorage.removeItem(HISTORY_STORAGE_KEY);
      } catch {
        // Ignore
      }
      setHistory([]);
    }
  };

  const handleDeleteAllData = () => {
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setSaveHistoryOptIn(false);
    setHistory([]);
    handleClearAll();
    setPrivacyNoticeMsg(strings.dataDeletedMsg);
  };

  const handleLoadHistoryEntry = (entry: HistoryEntry) => {
    setAnalysis(entry.analysis);
    setTimeout(() => {
      resultAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const attachedParts: string[] = [];
  if (textInput.trim()) attachedParts.push(strings.tabText);
  if (urlInput.trim()) attachedParts.push(strings.tabLink);
  if (imageState) attachedParts.push(strings.tabScreenshot);

  const tabItems: Array<{ id: InputTab; label: string; Icon: typeof FileText }> = [
    { id: 'text', label: strings.tabText, Icon: FileText },
    { id: 'link', label: strings.tabLink, Icon: LinkIcon },
    { id: 'screenshot', label: strings.tabScreenshot, Icon: ImageIcon },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 text-[#111827] dark:text-slate-100 transition-colors">
      {!sharedReport && !preloaderDone && (
        <PreloaderOverlay onDone={() => setPreloaderDone(true)} />
      )}

      <Header
        strings={strings}
        onJumpToChecker={handleJumpToChecker}
        onOpenDrawer={() => setDrawerOpen(true)}
        onGoHome={closeSubViews}
      />

      {!sharedReport && !activeLegalPage && (
        <NavigationChrome
          strings={strings}
          uiLanguage={uiLanguage}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onJumpToChecker={handleJumpToChecker}
          drawerOpen={drawerOpen}
          onCloseDrawer={() => setDrawerOpen(false)}
        />
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 sm:py-12 space-y-14">
        {sharedReport ? (
          <SharedReportView
            report={sharedReport}
            onBackToChecker={() => {
              closeSubViews();
            }}
          />
        ) : activeLegalPage ? (
          <LegalPageView
            kind={activeLegalPage}
            uiLanguage={uiLanguage}
            largePrint={largePrint}
            onBack={() => closeSubViews()}
            onSwitchLegalPage={(kind) => openLegalPage(kind)}
          />
        ) : (
          <>
            {/* Landing Story, Website Explanation & Animations */}
            <HeroBanner
              uiLanguage={uiLanguage}
              strings={strings}
              largePrint={largePrint}
              onJumpToChecker={handleJumpToChecker}
            />

            <AboutScamShieldSection
              uiLanguage={uiLanguage}
              largePrint={largePrint}
            />

            <ProblemSection uiLanguage={uiLanguage} largePrint={largePrint} />

            <PinnedHowItWorksSection
              uiLanguage={uiLanguage}
              largePrint={largePrint}
            />

            <FeaturesAndStatsSection
              uiLanguage={uiLanguage}
              largePrint={largePrint}
            />

            <ShowcaseAndMarqueeSection
              uiLanguage={uiLanguage}
              largePrint={largePrint}
            />

            {/* Main Interactive Safety Checker */}
            <section
              id="checker"
              aria-labelledby="checker-heading"
              className="border-t border-[#E2DDD3] dark:border-slate-800 pt-10 space-y-5"
            >
              <div className="max-w-3xl space-y-2" data-anim="fade-up">
                <h2
                  id="checker-heading"
                  className={`font-display font-bold tracking-tight text-[#111827] dark:text-slate-50 ${
                    largePrint ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'
                  }`}
                >
                  {uiLanguage === 'hi'
                    ? 'अपना संदेश, लिंक या स्क्रीनशॉट जांचें'
                    : 'Check a message, link, or screenshot'}
                </h2>
                <p
                  className={`text-[#4B5563] dark:text-slate-300 ${
                    largePrint ? 'text-lg' : 'text-base'
                  }`}
                >
                  {strings.heroSubtitle}
                </p>
              </div>

              {/* Workspace Controls Toolbar (Language + Large Print + Privacy + Theme) */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-medium text-[#4B5563] dark:text-slate-300">
                    {strings.languageLabel}:
                  </span>
                  <div
                    role="group"
                    aria-label={strings.languageLabel}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#F2EFE9] dark:bg-slate-800 p-1"
                  >
                    {(
                      [
                        {
                          id: 'auto',
                          label: uiLanguage === 'hi' ? 'ऑटो (EN/HI)' : 'Auto (EN/HI)',
                        },
                        { id: 'en', label: 'English' },
                        { id: 'hi', label: 'हिंदी' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleLanguageChange(opt.id)}
                        className={`min-h-[36px] rounded-md px-3 py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          languagePref === opt.id
                            ? 'bg-white dark:bg-slate-700 text-[#111827] dark:text-white shadow-sm'
                            : 'text-[#4B5563] dark:text-slate-300 hover:text-[#111827] dark:hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[#374151] dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={largePrint}
                      onChange={(e) => setLargePrint(e.target.checked)}
                      className="h-4 w-4 accent-[#1D4ED8] cursor-pointer"
                    />
                    <span>{strings.largePrintLabel}</span>
                  </label>

                  <label className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[#374151] dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={saveHistoryOptIn}
                      onChange={(e) => handleToggleHistoryOptIn(e.target.checked)}
                      className="h-4 w-4 accent-[#1D4ED8] cursor-pointer"
                    />
                    <span>
                      {saveHistoryOptIn ? strings.historyOnLabel : strings.historyOffLabel}
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={handleToggleTheme}
                    aria-label="Toggle light or dark theme"
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD3] dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 px-3 py-1 text-sm font-semibold text-[#111827] dark:text-slate-100 cursor-pointer"
                  >
                    {theme === 'dark' ? (
                      <>
                        <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                        <span>Light</span>
                      </>
                    ) : (
                      <>
                        <Moon className="h-4 w-4 text-slate-700" aria-hidden="true" />
                        <span>Dark</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {privacyNoticeMsg && (
                <div
                  role="status"
                  className="rounded-xl border border-[#BBF7D0] dark:border-emerald-900 bg-[#F0FDF4] dark:bg-emerald-950/40 px-4 py-3 text-sm font-medium text-[#166534] dark:text-emerald-200"
                >
                  {privacyNoticeMsg}
                </div>
              )}

              {/* Desktop 12-Column Workspace Grid */}
              <div className="grid gap-6 lg:grid-cols-12 items-start">
                {/* Left 8 Cols: Main Submission Card */}
                <div className="lg:col-span-8 rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
                  {/* 3 Primary Input Tabs with Sliding Underline */}
                  <div
                    role="tablist"
                    aria-label="Choose what you want to check"
                    className="grid grid-cols-3 border-b border-[#E2DDD3] dark:border-slate-800"
                  >
                  {tabItems.map(({ id, label, Icon }) => {
                    const active = activeTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(id)}
                        className={`relative min-h-[48px] inline-flex items-center justify-center gap-2 px-3 py-2.5 text-sm sm:text-base font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'text-[#1D4ED8] dark:text-blue-400'
                            : 'text-[#4B5563] dark:text-slate-400 hover:text-[#111827] dark:hover:text-slate-100'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{label}</span>
                        {active && (
                          <motion.div
                            layoutId={reducedMotion ? undefined : 'checker-tab-underline'}
                            className="absolute inset-x-2 bottom-0 h-0.5 bg-[#1D4ED8] dark:bg-blue-400 rounded-full"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Crossfading Tab Content */}
                <AnimatePresence mode="wait">
                  {activeTab === 'text' && (
                    <motion.div
                      key="tab-text"
                      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-2"
                    >
                      <label htmlFor="scamshield-text" className="sr-only">
                        {strings.tabText}
                      </label>
                      <textarea
                        ref={textAreaRef}
                        id="scamshield-text"
                        rows={5}
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder={strings.textPlaceholder}
                        className={`w-full rounded-xl border border-[#D6D0C4] dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 p-4 text-[#111827] dark:text-slate-100 placeholder-[#6B7280] dark:placeholder-slate-500 focus:border-[#1D4ED8] focus:bg-white dark:focus:bg-slate-900 ${
                          largePrint ? 'text-lg leading-relaxed' : 'text-base leading-relaxed'
                        }`}
                      />
                    </motion.div>
                  )}

                  {activeTab === 'link' && (
                    <motion.div
                      key="tab-link"
                      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-2"
                    >
                      <label htmlFor="scamshield-url" className="sr-only">
                        {strings.tabLink}
                      </label>
                      <input
                        id="scamshield-url"
                        type="url"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder={strings.linkPlaceholder}
                        className={`w-full min-h-[52px] rounded-xl border border-[#D6D0C4] dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 px-4 py-3 font-mono-nums text-[#111827] dark:text-slate-100 placeholder-[#6B7280] dark:placeholder-slate-500 focus:border-[#1D4ED8] focus:bg-white dark:focus:bg-slate-900 ${
                          largePrint ? 'text-lg' : 'text-base'
                        }`}
                      />
                    </motion.div>
                  )}

                  {activeTab === 'screenshot' && (
                    <motion.div
                      key="tab-screenshot"
                      initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
                      transition={{ duration: 0.16 }}
                      className="space-y-4"
                    >
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDraggingOver(true);
                        }}
                        onDragLeave={() => setIsDraggingOver(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDraggingOver(false);
                          handleFileSelection(e.dataTransfer.files?.[0]);
                        }}
                        className={`rounded-xl border-2 border-dashed p-6 text-center space-y-3 transition-colors ${
                          isDraggingOver
                            ? 'border-[#1D4ED8] bg-[#EFF6FF]/60 dark:bg-blue-950/30 animate-pulse'
                            : 'border-[#D6D0C4] dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950'
                        }`}
                      >
                        <Upload
                          className="mx-auto h-8 w-8 text-[#4B5563] dark:text-slate-400"
                          aria-hidden="true"
                        />
                        <div className="space-y-1">
                          <p
                            className={`font-semibold text-[#111827] dark:text-slate-100 ${
                              largePrint ? 'text-lg' : 'text-base'
                            }`}
                          >
                            {strings.uploadTitle}
                          </p>
                          <p className="text-sm text-[#4B5563] dark:text-slate-400">
                            {strings.uploadHint}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={(e) => handleFileSelection(e.target.files?.[0])}
                            className="sr-only"
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="min-h-[44px] rounded-lg bg-white dark:bg-slate-800 border border-[#D6D0C4] dark:border-slate-700 px-4 py-2 text-sm font-semibold text-[#111827] dark:text-slate-100 hover:bg-[#F2EFE9] dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          >
                            {strings.uploadTitle}
                          </button>

                          <button
                            type="button"
                            onClick={handleLoadSampleScreenshot}
                            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border border-[#D6D0C4] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-[#1D4ED8] dark:text-blue-400 hover:bg-[#EFF6FF] dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          >
                            <ImageIcon className="h-4 w-4" aria-hidden="true" />
                            <span>{strings.trySampleScreenshot}</span>
                          </button>
                        </div>
                      </div>

                      {imageState && (
                        <div className="relative overflow-hidden flex items-center justify-between gap-4 rounded-xl border border-[#E2DDD3] dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 p-3">
                          {loading && !reducedMotion && (
                            <div
                              aria-hidden="true"
                              className="laser-scan-bar pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#1D4ED8] to-transparent"
                            />
                          )}
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="relative h-20 w-20 rounded-lg overflow-hidden border border-[#E2DDD3] dark:border-slate-700 shrink-0">
                              <img
                                src={imageState.dataUrl}
                                alt="Selected screenshot preview"
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#111827] dark:text-slate-100 truncate">
                                {imageState.fileName}
                              </p>
                              <p className="text-xs text-[#4B5563] dark:text-slate-400">
                                Ready to inspect text, logos, and links
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setImageState(null)}
                            aria-label="Remove screenshot"
                            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#4B5563] dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-[#111827] cursor-pointer"
                          >
                            <X className="h-5 w-5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Friendly Error Feedback */}
                <AnimatePresence>
                  {errorMsg && (
                    <motion.div
                      role="alert"
                      initial={reducedMotion ? false : { opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={reducedMotion ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="rounded-xl border border-[#FECACA] dark:border-red-900 bg-[#FEF2F2] dark:bg-red-950/50 px-4 py-3 text-sm font-medium text-[#991B1B] dark:text-red-200"
                    >
                      {errorMsg}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit Row + Combined Inputs Summary */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-[#F2EFE9] dark:border-slate-800 pt-4">
                  <div className="text-sm text-[#4B5563] dark:text-slate-400">
                    {attachedParts.length > 0 ? (
                      <span>
                        Included in check:{' '}
                        <strong className="text-[#111827] dark:text-slate-100">
                          {attachedParts.join(' · ')}
                        </strong>
                      </span>
                    ) : (
                      <span>You can combine text, a link, and a screenshot in one check.</span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {(textInput || urlInput || imageState || analysis) && (
                      <button
                        type="button"
                        onClick={handleClearAll}
                        disabled={loading}
                        className="min-h-[48px] rounded-xl border border-[#D6D0C4] dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-[#374151] dark:text-slate-200 hover:bg-[#F2EFE9] dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        {strings.clearAll}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => runAnalysis()}
                      className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 py-3 text-base font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                          <span>{strings.analyzingButton}</span>
                        </>
                      ) : (
                        <>
                          <Shield className="h-5 w-5" aria-hidden="true" />
                          <span>{strings.analyzeButton}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                </div>

                {/* Right 4 Cols: Desktop Quick Safety Guide */}
                <aside className="lg:col-span-4 rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
                  <h3 className="font-display text-lg font-bold text-[#111827] dark:text-slate-100">
                    {uiLanguage === 'hi'
                      ? 'यह जांच क्या परखती है?'
                      : 'What ScamShield checks'}
                  </h3>
                  <ul className="space-y-3 text-sm text-[#4B5563] dark:text-slate-300">
                    <li className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {uiLanguage === 'hi'
                          ? 'डर दिखाने, OTP/PIN मांगने और पैसे या गिफ्ट कार्ड के जाल की जांच।'
                          : 'Spots panic threats, OTP/PIN requests, and advance-fee or gift-card traps.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {uiLanguage === 'hi'
                          ? 'बैंक या ब्रांड के नकली लिंक (जैसे paypa1) और संदिग्ध वेबसाइट डोमेन की पहचान।'
                          : 'Detects lookalike brand links (like paypa1), shorteners, and unsafe redirects.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {uiLanguage === 'hi'
                          ? 'स्क्रीनशॉट से टेक्स्ट और लोगो पढ़कर संदिग्ध हिस्से चिन्हित करता है।'
                          : 'Reads screenshots to highlight suspicious lines and phone numbers visually.'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {uiLanguage === 'hi'
                          ? 'निजी नंबर अपने आप छुपाए जाते हैं और कोई डेटा सेव नहीं होता।'
                          : 'Phone numbers are masked automatically and nothing is stored by default.'}
                      </span>
                    </li>
                  </ul>
                  <div className="border-t border-[#F2EFE9] dark:border-slate-800 pt-3 flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400">
                    <span>
                      {uiLanguage === 'hi' ? 'अंग्रेजी और हिंदी' : 'English & हिंदी'}
                    </span>
                    <button
                      type="button"
                      onClick={() => openLegalPage('privacy-policy')}
                      className="font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer"
                    >
                      {uiLanguage === 'hi' ? 'गोपनीयता नीति' : 'Privacy Policy'}
                    </button>
                  </div>
                </aside>
              </div>
            </section>

            {/* Step-by-Step Analyzing Progress & Result Area */}
            <div ref={resultAnchorRef}>
              {loading && (
                <div
                  aria-busy="true"
                  aria-live="polite"
                  className="rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5"
                >
                  <p className="font-display text-lg font-bold text-[#111827] dark:text-slate-100">
                    {strings.analyzingButton}
                  </p>
                  <ul className="space-y-3">
                    {strings.analyzingSteps.map((stepLabel, idx) => {
                      const done = idx < analyzingStepIdx;
                      const active = idx === analyzingStepIdx;
                      return (
                        <li
                          key={stepLabel}
                          className={`flex items-center gap-3 text-sm sm:text-base transition-opacity ${
                            done || active
                              ? 'opacity-100 text-[#111827] dark:text-slate-100 font-medium'
                              : 'opacity-45 text-[#6B7280] dark:text-slate-500'
                          }`}
                        >
                          {done ? (
                            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#16A34A] text-white">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          ) : active ? (
                            <Loader2
                              className="h-6 w-6 animate-spin text-[#1D4ED8] dark:text-blue-400"
                              aria-hidden="true"
                            />
                          ) : (
                            <span className="inline-block h-6 w-6 rounded-full border border-[#CBD5E1] dark:border-slate-700" />
                          )}
                          <span>{stepLabel}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {!loading && analysis && (
                <ResultReport
                  analysis={analysis}
                  strings={strings}
                  imageDataUrl={imageState?.dataUrl}
                  largePrint={largePrint}
                />
              )}
            </div>

            {/* 15 Interactive Test Cases */}
            <SampleCasesSection
              uiLanguage={uiLanguage}
              largePrint={largePrint}
              onSelectCase={handleSelectTestCase}
            />

            {/* Privacy & Delete My Data */}
            <HowItWorksAndPrivacy
              uiLanguage={uiLanguage}
              strings={strings}
              largePrint={largePrint}
              history={history}
              onLoadHistoryEntry={handleLoadHistoryEntry}
              onDeleteAllData={handleDeleteAllData}
            />

            {/* Privacy Policy & Terms of Service Summary */}
            <LegalPoliciesSection
              uiLanguage={uiLanguage}
              largePrint={largePrint}
              onOpenLegalPage={openLegalPage}
            />

            {/* Testimonials Grid/Carousel + FAQ Accordion */}
            <TestimonialsAndFaqSection
              uiLanguage={uiLanguage}
              largePrint={largePrint}
            />
          </>
        )}
      </main>

      <footer className="border-t border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 py-10 mt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 grid gap-8 md:grid-cols-2 lg:grid-cols-4 text-sm text-[#4B5563] dark:text-slate-400">
          <div className="space-y-2">
            <p className="font-display text-base font-bold text-[#111827] dark:text-slate-100">
              ScamShield
            </p>
            <p className="leading-relaxed">
              {uiLanguage === 'hi'
                ? 'सरल भाषा में संदेश, लिंक और स्क्रीनशॉट सुरक्षा जांच।'
                : 'Plain-language scam, phishing, and misinformation checker for everyday people and families.'}
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-display font-semibold text-[#111827] dark:text-slate-100">
              {uiLanguage === 'hi' ? 'मुख्य भाग' : 'Sections'}
            </p>
            <ul className="space-y-1.5">
              <li>
                <a
                  href="#about"
                  onClick={() => closeSubViews()}
                  className="hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4"
                >
                  {uiLanguage === 'hi' ? 'ScamShield क्या है' : 'What is ScamShield'}
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  onClick={() => closeSubViews()}
                  className="hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4"
                >
                  {strings.navHowItWorks}
                </a>
              </li>
              <li>
                <a
                  href="#checker"
                  onClick={(e) => {
                    e.preventDefault();
                    handleJumpToChecker();
                  }}
                  className="hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4"
                >
                  {strings.navChecker}
                </a>
              </li>
              <li>
                <a
                  href="#examples"
                  onClick={() => closeSubViews()}
                  className="hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4"
                >
                  {strings.navExamples}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-display font-semibold text-[#111827] dark:text-slate-100">
              {uiLanguage === 'hi' ? 'नीति और शर्तें' : 'Legal & Privacy'}
            </p>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => openLegalPage('privacy-policy')}
                  className="hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4 cursor-pointer"
                >
                  {uiLanguage === 'hi' ? 'गोपनीयता नीति (Privacy Policy)' : 'Privacy Policy'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => openLegalPage('terms-of-service')}
                  className="hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4 cursor-pointer"
                >
                  {uiLanguage === 'hi' ? 'सेवा की शर्तें (Terms of Service)' : 'Terms of Service'}
                </button>
              </li>
              <li>
                <a
                  href="#privacy"
                  onClick={() => closeSubViews()}
                  className="hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4"
                >
                  {strings.deleteMyData}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-display font-semibold text-[#111827] dark:text-slate-100">
              {uiLanguage === 'hi' ? 'भाषा और सूचना' : 'Language & Notice'}
            </p>
            <p>
              {uiLanguage === 'hi'
                ? 'केवल अंग्रेजी और हिंदी भाषा में उपलब्ध।'
                : 'Supported languages: English & हिंदी only.'}
            </p>
            <p className="text-xs text-[#6B7280] dark:text-slate-500">
              {uiLanguage === 'hi'
                ? 'यह केवल सुरक्षा मार्गदर्शन है, कानूनी या वित्तीय सलाह नहीं।'
                : 'This is guidance only, not legal or financial advice.'}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
