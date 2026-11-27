import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import type { UiStrings } from '../i18n/strings';
import type { SupportedLanguage } from '../types/scamshield';
import { prefersReducedMotion } from '../utils/scrollAnimations';

interface NavigationChromeProps {
  strings: UiStrings;
  uiLanguage: SupportedLanguage;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onJumpToChecker: () => void;
  drawerOpen: boolean;
  onCloseDrawer: () => void;
}

const SPY_SECTIONS = [
  { id: 'hero', labelEn: 'Top', labelHi: 'शीर्ष' },
  { id: 'about', labelEn: 'About', labelHi: 'परिचय' },
  { id: 'problem', labelEn: 'Scam Signs', labelHi: 'खतरे' },
  { id: 'how-it-works', labelEn: 'How it works', labelHi: 'प्रक्रिया' },
  { id: 'checker', labelEn: 'Checker', labelHi: 'जांच' },
  { id: 'examples', labelEn: 'Test Cases', labelHi: 'उदाहरण' },
  { id: 'reviews', labelEn: 'Reviews', labelHi: 'समीक्षाएं' },
  { id: 'faq', labelEn: 'FAQ', labelHi: 'सवाल' },
];

export function PreloaderOverlay({ onDone }: { onDone: () => void }) {
  const [visible, setVisible] = useState(() => !prefersReducedMotion());

  useEffect(() => {
    if (!visible) {
      onDone();
      return;
    }
    const timer = window.setTimeout(() => {
      setVisible(false);
      onDone();
    }, 620);
    return () => window.clearTimeout(timer);
  }, [visible, onDone]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF9F6] dark:bg-slate-950 transition-opacity duration-300"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="shield-float rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <ShieldCheck className="h-10 w-10 text-[#1D4ED8] dark:text-blue-400" />
        </div>
        <span className="font-display text-lg font-bold tracking-tight text-[#111827] dark:text-slate-100">
          ScamShield
        </span>
      </div>
    </div>
  );
}

export function NavigationChrome({
  strings,
  uiLanguage,
  theme,
  onToggleTheme,
  onJumpToChecker,
  drawerOpen,
  onCloseDrawer,
}: NavigationChromeProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showFloating, setShowFloating] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Top progress bar + floating buttons (>300px) + scroll-spy
  useEffect(() => {
    let ticking = false;
    const updateScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      setScrollProgress(pct);
      setShowFloating(scrollTop > 300);

      for (let i = SPY_SECTIONS.length - 1; i >= 0; i--) {
        const el = document.getElementById(SPY_SECTIONS[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.38) {
            setActiveSection(SPY_SECTIONS[i].id);
            break;
          }
        }
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Drawer Esc close + Focus trap
  useEffect(() => {
    if (!drawerOpen) return;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseDrawer();
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen, onCloseDrawer]);

  return (
    <>
      {/* 1. Top Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-50 h-1 pointer-events-none bg-transparent"
      >
        <div
          className="h-full bg-[#1D4ED8] dark:bg-blue-400 origin-left"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>

      {/* 2A. Left Side Scroll Scam Red-Light Radar Rail */}
      <div
        aria-hidden="true"
        className="hidden 2xl:flex fixed left-5 top-1/2 -translate-y-1/2 z-20 flex-col items-center pointer-events-none"
      >
        <div className="relative h-64 w-1 rounded-full bg-[#E2DDD3] dark:bg-slate-800 overflow-visible">
          <div
            className="absolute inset-x-0 top-0 rounded-full bg-gradient-to-b from-[#DC2626] via-[#EF4444] to-[#1D4ED8] origin-top"
            style={{
              height: '100%',
              transform: `scaleY(${Math.max(0.06, scrollProgress)})`,
            }}
          />
          <span
            className="scam-red-light absolute -left-1.5 h-4 w-4 rounded-full border-2 border-white dark:border-slate-950"
            style={{
              top: `calc(${Math.round(scrollProgress * 100)}% - 8px)`,
            }}
          />
        </div>
      </div>

      {/* 2B. Right Side Navigation Dots + Red Alert Indicators */}
      <nav
        aria-label="Section quick navigation"
        className="hidden 2xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col gap-2.5"
      >
        {SPY_SECTIONS.map((sec) => {
          const active = activeSection === sec.id;
          const isScamZone = sec.id === 'problem' || sec.id === 'showcase';
          const label = uiLanguage === 'hi' ? sec.labelHi : sec.labelEn;
          return (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              aria-label={label}
              title={label}
              className="group flex items-center justify-end gap-2 py-0.5"
            >
              <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xs font-medium text-[#374151] dark:text-slate-300 bg-white dark:bg-slate-900 border border-[#E2DDD3] dark:border-slate-700 rounded px-2 py-0.5 shadow-xs">
                {label}
              </span>
              <span
                className={`block rounded-full transition-transform ${
                  active && isScamZone
                    ? 'scam-red-light h-3.5 w-3.5'
                    : active
                    ? 'h-3 w-3 bg-[#1D4ED8] dark:bg-blue-400 scale-110'
                    : isScamZone
                    ? 'h-2.5 w-2.5 bg-[#DC2626]/70 group-hover:bg-[#DC2626]'
                    : 'h-2 w-2 bg-[#CBD5E1] dark:bg-slate-600 group-hover:bg-[#64748B]'
                }`}
              />
            </a>
          );
        })}
      </nav>

      {/* 3. Floating Side Buttons ("Check now", "Back to top") after 300px scroll */}
      <div
        className={`fixed bottom-5 right-5 z-30 flex flex-col items-end gap-2.5 transition-all duration-200 ${
          showFloating
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={onJumpToChecker}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>{strings.navCta}</span>
        </button>

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#E2DDD3] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#111827] dark:text-slate-100 shadow-md hover:bg-[#F2EFE9] dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* 4. Slide-In Side Drawer Menu with Backdrop, Esc Close & Focus Trap */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={onCloseDrawer}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            aria-hidden="true"
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation and appearance menu"
            className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col justify-between border-l border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl"
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#E2DDD3] dark:border-slate-800 pb-4">
                <span className="font-display text-lg font-bold text-[#111827] dark:text-slate-100">
                  {strings.brandName}
                </span>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={onCloseDrawer}
                  aria-label="Close menu"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#4B5563] dark:text-slate-300 hover:bg-[#F2EFE9] dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <nav aria-label="Drawer navigation" className="flex flex-col gap-1">
                {SPY_SECTIONS.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    onClick={onCloseDrawer}
                    className="min-h-[44px] flex items-center rounded-lg px-3 py-2 text-base font-medium text-[#111827] dark:text-slate-100 hover:bg-[#F2EFE9] dark:hover:bg-slate-800 transition-colors"
                  >
                    {uiLanguage === 'hi' ? sec.labelHi : sec.labelEn}
                  </a>
                ))}
              </nav>

              <div className="border-t border-[#E2DDD3] dark:border-slate-800 pt-5 space-y-3">
                <p className="text-xs font-semibold text-[#6B7280] dark:text-slate-400">
                  {uiLanguage === 'hi' ? 'रंग मोड' : 'Appearance'}
                </p>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="flex w-full min-h-[44px] items-center justify-between rounded-xl border border-[#E2DDD3] dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-[#111827] dark:text-slate-100 cursor-pointer"
                >
                  <span>
                    {theme === 'dark'
                      ? uiLanguage === 'hi'
                        ? 'डार्क मोड चालू'
                        : 'Dark mode active'
                      : uiLanguage === 'hi'
                      ? 'लाइट मोड चालू'
                      : 'Light mode active'}
                  </span>
                  {theme === 'dark' ? (
                    <Moon className="h-4 w-4 text-blue-400" aria-hidden="true" />
                  ) : (
                    <Sun className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onCloseDrawer();
                onJumpToChecker();
              }}
              className="w-full min-h-[48px] rounded-xl bg-[#1D4ED8] px-4 py-3 text-base font-semibold text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              {strings.navCta}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
