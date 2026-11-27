import { useEffect, useState } from 'react';
import { Menu, ShieldCheck } from 'lucide-react';
import type { UiStrings } from '../i18n/strings';

interface HeaderProps {
  strings: UiStrings;
  onJumpToChecker: () => void;
  onOpenDrawer: () => void;
  onGoHome?: () => void;
}

export function Header({
  strings,
  onJumpToChecker,
  onOpenDrawer,
  onGoHome,
}: HeaderProps) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const currentY = window.scrollY;
        setScrolled(currentY > 24);
        if (currentY > 120 && currentY > lastY + 8) {
          setHidden(true);
        } else if (currentY < lastY - 8 || currentY <= 80) {
          setHidden(false);
        }
        lastY = currentY;
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-30 border-b border-[#E2DDD3] dark:border-slate-800 transition-transform duration-200 ${
        hidden ? '-translate-y-full' : 'translate-y-0'
      } ${
        scrolled
          ? 'bg-[#FAF9F6]/85 dark:bg-slate-950/85 backdrop-blur-md shadow-xs'
          : 'bg-[#FAF9F6] dark:bg-slate-950'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6 lg:px-10">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            onGoHome?.();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#111827] dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          <ShieldCheck className="h-6 w-6 text-[#1D4ED8] dark:text-blue-400" aria-hidden="true" />
          <span>{strings.brandName}</span>
        </a>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4B5563] dark:text-slate-300"
        >
          <a
            href="#about"
            className="py-2 hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {strings.navProblem}
          </a>
          <a
            href="#how-it-works"
            className="py-2 hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {strings.navHowItWorks}
          </a>
          <a
            href="#checker"
            onClick={(e) => {
              e.preventDefault();
              onJumpToChecker();
            }}
            className="py-2 hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {strings.navChecker}
          </a>
          <a
            href="#examples"
            className="py-2 hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {strings.navExamples}
          </a>
          <a
            href="#faq"
            className="py-2 hover:text-[#111827] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {strings.navFaq}
          </a>
        </nav>

        {/* Zone 3: Single primary action (opens slide-in utility & navigation drawer) */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open menu and settings"
            className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
            <span>{strings.navMenu}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
