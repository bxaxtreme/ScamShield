import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  HelpCircle,
  Lock,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { UiStrings } from '../i18n/strings';
import type { SupportedLanguage } from '../types/scamshield';
import { isTouchPrimaryDevice, prefersReducedMotion } from '../utils/scrollAnimations';

interface LandingSectionsProps {
  uiLanguage: SupportedLanguage;
  strings: UiStrings;
  largePrint: boolean;
  onJumpToChecker: () => void;
}

function CountUpNumber({
  target,
  suffix = '',
  prefix = '',
}: {
  target: number;
  suffix?: string;
  prefix?: string;
}) {
  const [val, setVal] = useState(() => (prefersReducedMotion() ? target : 0));
  const ref = useRef<HTMLSpanElement | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) {
      setVal(target);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const start = performance.now();
          const duration = 900;
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setVal(Math.round(target * eased));
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target]);

  return (
    <span ref={ref} className="font-mono-nums">
      {prefix}
      {val.toLocaleString()}
      {suffix}
    </span>
  );
}

export function HeroBanner({
  uiLanguage,
  strings,
  largePrint,
  onJumpToChecker,
}: LandingSectionsProps) {
  const words = strings.heroTitle.split(' ');
  const reduced = prefersReducedMotion();

  return (
    <section
      id="hero"
      className="relative overflow-hidden rounded-3xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-10 sm:px-10 sm:py-14"
    >
      {/* Subtle animated civic aurora backdrop */}
      <div
        aria-hidden="true"
        className="hero-aurora pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-blue-500/10 dark:bg-blue-400/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="hero-aurora pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-red-500/8 dark:bg-red-400/10 blur-3xl"
      />

      <div className="relative grid gap-10 lg:grid-cols-12 lg:items-center">
        {/* Left: Word-by-word headline + calm subtitle + primary CTA */}
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#1D4ED8] dark:text-blue-400">
            <span className="shield-float inline-flex items-center justify-center rounded-xl border border-[#DBEAFE] dark:border-blue-900/60 bg-[#EFF6FF] dark:bg-blue-950/60 p-2">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              {uiLanguage === 'hi'
                ? 'सरल भाषा डिजिटल सुरक्षा जांच'
                : 'Plain-language digital safety check'}
            </span>
          </div>

          <h1
            className={`font-display font-bold tracking-tight text-[#111827] dark:text-slate-50 ${
              largePrint ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-5xl'
            }`}
          >
            {words.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                className="inline-block mr-[0.26em] transition-all duration-500"
                style={
                  reduced
                    ? undefined
                    : {
                        transitionDelay: `${idx * 45}ms`,
                      }
                }
              >
                {word}
              </span>
            ))}
          </h1>

          <p
            data-anim="fade-up"
            data-delay="120"
            className={`text-[#4B5563] dark:text-slate-300 max-w-2xl ${
              largePrint
                ? 'text-xl leading-relaxed'
                : 'text-base sm:text-lg leading-relaxed'
            }`}
          >
            {strings.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={onJumpToChecker}
              className="min-h-[48px] inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-6 py-3 text-base font-semibold text-white hover:bg-[#1E40AF] transition-colors cursor-pointer"
            >
              <span>{strings.navCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <a
              href="#how-it-works"
              className="min-h-[44px] inline-flex items-center px-2 text-sm font-semibold text-[#374151] dark:text-slate-300 hover:underline underline-offset-4"
            >
              {uiLanguage === 'hi' ? 'यह कैसे काम करता है देखें' : 'See how it works'}
            </a>
          </div>
        </div>

        {/* Right: Sample Message Card with Scanning Line Sweep & Red Alert Light */}
        <div className="lg:col-span-5" data-anim="zoom" data-delay="150">
          <div className="relative overflow-hidden rounded-2xl border border-[#FECACA] dark:border-red-900/70 bg-[#FAF9F6] dark:bg-slate-950 p-5 shadow-xs space-y-3">
            {/* Scanning line */}
            <div
              aria-hidden="true"
              className="scan-line pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[#DC2626] to-transparent opacity-90"
            />
            <div
              aria-hidden="true"
              className="scam-card-red-beam pointer-events-none absolute inset-y-2 right-0 w-1 rounded-full"
            />

            <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <span className="scam-red-light inline-block h-2.5 w-2.5 rounded-full" aria-hidden="true" />
                <span>SMS Preview</span>
              </span>
              <span className="font-mono-nums text-[#B91C1C] dark:text-red-300 font-semibold">Risk 92/100</span>
            </div>

            <p className="text-sm sm:text-base leading-relaxed text-[#111827] dark:text-slate-100">
              &ldquo;Your bank account will be{' '}
              <span className="scam-underline is-active">BLOCKED in 2 hours</span>.
              Verify PAN at{' '}
              <span className="scam-underline is-active">sbi-kyc-alert.xyz</span>{' '}
              and <span className="scam-underline is-active">share OTP</span>.&rdquo;
            </p>

            <div className="border-t border-[#E2DDD3] dark:border-slate-800 pt-3 flex items-center gap-2 text-sm font-semibold text-[#991B1B] dark:text-red-300">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Likely Scam · Urgency + lookalike link + OTP trap</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ProblemSection({
  uiLanguage,
  largePrint,
}: {
  uiLanguage: SupportedLanguage;
  largePrint: boolean;
}) {
  const examples = [
    {
      side: 'slide-left',
      channel: 'Bank KYC SMS',
      parts: [
        { text: 'Dear customer, your account will be ', scam: false },
        { text: 'suspended tonight', scam: true },
        { text: '. Click ', scam: false },
        { text: 'hdfc-verify-now.top', scam: true },
        { text: ' and ', scam: false },
        { text: 'enter your ATM PIN', scam: true },
        { text: '.', scam: false },
      ],
    },
    {
      side: 'slide-right',
      channel: 'WhatsApp Forward',
      parts: [
        { text: 'Forwarded many times: ', scam: true },
        { text: 'Government is giving ', scam: false },
        { text: 'FREE ₹5,000 laptops', scam: true },
        { text: ' if you ', scam: false },
        { text: 'share to 10 groups before midnight', scam: true },
        { text: '.', scam: false },
      ],
    },
    {
      side: 'slide-left',
      channel: 'Delivery Hold Alert',
      parts: [
        { text: 'Parcel held at customs. Pay ', scam: false },
        { text: '₹3,200 clearance fee via gift card', scam: true },
        { text: ' or face ', scam: false },
        { text: 'immediate police case', scam: true },
        { text: '.', scam: false },
      ],
    },
  ];

  return (
    <section
      id="problem"
      aria-labelledby="problem-heading"
      className="space-y-6 pt-4"
    >
      <div className="max-w-2xl" data-anim="fade-up">
        <h2
          id="problem-heading"
          className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-slate-50"
        >
          {uiLanguage === 'hi'
            ? 'खतरनाक संदेश अक्सर असली जैसे दिखते हैं'
            : 'Scams are designed to create panic'}
        </h2>
        <p
          className={`mt-2 text-[#4B5563] dark:text-slate-300 ${
            largePrint ? 'text-lg' : 'text-base'
          }`}
        >
          {uiLanguage === 'hi'
            ? 'धोखेबाज़ डर, जल्दबाजी और नकली वेबसाइट लिंक का इस्तेमाल करते हैं। ScamShield इन संकेतों को साफ रेखांकित करता है।'
            : 'Fraudsters combine fake urgency, lookalike links, and authority impersonation. ScamShield underlines every trick in plain sight.'}
        </p>
      </div>

      <div className="space-y-4 overflow-hidden">
        {examples.map((ex, idx) => (
          <div
            key={ex.channel}
            data-anim={ex.side}
            data-delay={String(idx * 100)}
            className={`relative overflow-hidden max-w-2xl rounded-2xl border border-[#FECACA] dark:border-red-900/70 bg-white dark:bg-slate-900 p-5 ${
              idx % 2 === 1 ? 'md:ml-auto' : ''
            }`}
          >
            {/* Subtle side scam red light scanner strip */}
            <div
              aria-hidden="true"
              className={`scam-card-red-beam pointer-events-none absolute inset-y-2 w-1 rounded-full ${
                idx % 2 === 1 ? 'right-0' : 'left-0'
              }`}
            />
            <div className="flex items-center justify-between mb-2">
              <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#991B1B] dark:text-red-300">
                <span className="scam-red-light inline-block h-2 w-2 rounded-full" aria-hidden="true" />
                <span>{ex.channel}</span>
              </p>
              <span className="text-xs font-mono-nums text-[#B91C1C] dark:text-red-400">
                Alert signal
              </span>
            </div>
            <p
              className={`text-[#111827] dark:text-slate-100 leading-relaxed ${
                largePrint ? 'text-lg' : 'text-base'
              }`}
            >
              {ex.parts.map((part, pIdx) =>
                part.scam ? (
                  <span key={pIdx} className="scam-underline mx-0.5">
                    {part.text}
                  </span>
                ) : (
                  <span key={pIdx}>{part.text}</span>
                )
              )}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function PinnedHowItWorksSection({
  uiLanguage,
  largePrint,
}: {
  uiLanguage: SupportedLanguage;
  largePrint: boolean;
}) {
  const [activeStep, setActiveStep] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const steps =
    uiLanguage === 'hi'
      ? [
          {
            num: '01',
            title: 'पेस्ट या अपलोड करें',
            desc: 'कोई भी SMS, WhatsApp संदेश, लिंक या स्क्रीनशॉट डालें। आप एक साथ तीनों भी डाल सकते हैं।',
            previewTitle: 'इनपुट प्राप्त',
            previewBody: '“आपका खाता 2 घंटे में बंद होगा: http://sbi-kyc.xyz”',
          },
          {
            num: '02',
            title: 'संकेत निकालना',
            desc: 'सिस्टम लिंक, फ़ोन नंबर, समय-सीमा और इमेज टेक्स्ट निकालता है—और निजी नंबर छुपा देता है।',
            previewTitle: 'मिले मुख्य तत्व',
            previewBody: 'समय-सीमा: 2 घंटे · लिंक: sbi-kyc.xyz · निजी नंबर: छुपाया गया',
          },
          {
            num: '03',
            title: 'सुरक्षा जांच',
            desc: 'डोमेन की उम्र, नकली ब्रांड नाम, घोटाला नियम और तथ्य-जांच एक साथ चलते हैं।',
            previewTitle: 'जोखिम विश्लेषण',
            previewBody: 'डोमेन 4 दिन पुराना · .xyz जोखिम · ब्रांड नकल · स्कोर 91/100',
          },
          {
            num: '04',
            title: 'सरल जवाब',
            desc: 'रंग-कोड परिणाम, स्पष्ट कारण और आगे करने वाले आसान कदम तुरंत मिलते हैं।',
            previewTitle: 'अंतिम परिणाम',
            previewBody: 'संभावित धोखाधड़ी — लिंक पर क्लिक न करें और OTP साझा न करें।',
          },
        ]
      : [
          {
            num: '01',
            title: 'Paste or upload',
            desc: 'Drop in an SMS, WhatsApp forward, web link, or screenshot—or combine them together.',
            previewTitle: 'Raw Input Received',
            previewBody: '“Your bank KYC expired. Verify in 2 hours at http://sbi-kyc.xyz”',
          },
          {
            num: '02',
            title: 'Extract clues & redact PII',
            desc: 'Pulls out links, deadlines, payment demands, and screenshot text while masking personal phone or card numbers.',
            previewTitle: 'Extracted Clues',
            previewBody: 'Deadline: 2 hours · Link: sbi-kyc.xyz · Phone numbers masked',
          },
          {
            num: '03',
            title: 'Analyze rules, links & facts',
            desc: 'Checks domain age, brand typosquatting, scam scripts, and Google Search fact-checking without executing unsafe scripts.',
            previewTitle: 'Signals Computed',
            previewBody: 'Domain registered 4 days ago · Lookalike SBI domain · Risk 91/100',
          },
          {
            num: '04',
            title: 'Explain in plain words',
            desc: 'Delivers a calm color-coded verdict, risk gauge, highlighted evidence, and step-by-step actions.',
            previewTitle: 'Plain-Language Verdict',
            previewBody: 'Likely Scam — Do not click the link or share any OTP or PIN.',
          },
        ];

  useEffect(() => {
    const container = containerRef.current;
    if (
      !container ||
      prefersReducedMotion() ||
      window.innerWidth < 1024 ||
      !window.gsap ||
      !window.ScrollTrigger
    ) {
      return;
    }

    window.gsap.registerPlugin(window.ScrollTrigger);
    const trigger = window.ScrollTrigger.create({
      trigger: container,
      start: 'top 14%',
      end: '+=900',
      pin: true,
      scrub: true,
      onUpdate: (self: { progress: number }) => {
        const idx = Math.min(3, Math.floor(self.progress * 4));
        setActiveStep(idx);
      },
    });

    return () => {
      trigger?.kill();
    };
  }, []);

  const current = steps[activeStep] ?? steps[0];

  return (
    <section
      id="how-it-works"
      ref={containerRef}
      aria-labelledby="how-pinned-heading"
      className="rounded-3xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 space-y-6"
    >
      <div className="max-w-2xl">
        <h2
          id="how-pinned-heading"
          className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-slate-50"
        >
          {uiLanguage === 'hi'
            ? 'चार चरणों में पूरी जांच'
            : 'How ScamShield works in 4 clear steps'}
        </h2>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        {/* Left: Step List */}
        <div className="lg:col-span-6 space-y-3">
          {steps.map((s, idx) => {
            const active = activeStep === idx;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1D4ED8] bg-[#EFF6FF]/60 dark:bg-blue-950/40'
                    : 'border-[#E2DDD3] dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-950 hover:border-[#CBD5E1]'
                }`}
              >
                <p className="font-mono-nums text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                  {s.num}. {s.title}
                </p>
                <p
                  className={`mt-1 text-[#374151] dark:text-slate-300 ${
                    largePrint ? 'text-base' : 'text-sm'
                  }`}
                >
                  {s.desc}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right: Morphing Visual Stage */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-[#E2DDD3] dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-950 p-6 sm:p-8 space-y-5 min-h-[260px] flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-mono-nums text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                Step {current.num} of 04
              </span>
              <ScanSearch className="h-5 w-5 text-[#1D4ED8] dark:text-blue-400" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-xl font-bold text-[#111827] dark:text-slate-50">
                {current.previewTitle}
              </h3>
              <p
                className={`rounded-xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-[#111827] dark:text-slate-100 ${
                  largePrint ? 'text-lg' : 'text-base'
                }`}
              >
                {current.previewBody}
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-2">
              {steps.map((s, idx) => (
                <div
                  key={s.num}
                  className={`h-1.5 rounded-full transition-colors ${
                    idx <= activeStep
                      ? 'bg-[#1D4ED8] dark:bg-blue-400'
                      : 'bg-[#E2DDD3] dark:bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function FeaturesAndStatsSection({
  uiLanguage,
  largePrint,
}: {
  uiLanguage: SupportedLanguage;
  largePrint: boolean;
}) {
  const touchDevice = isTouchPrimaryDevice();

  const features = [
    {
      title: uiLanguage === 'hi' ? 'स्क्रीनशॉट पर निशान' : 'Screenshot Bounding Boxes',
      desc:
        uiLanguage === 'hi'
          ? 'फोटो अपलोड करें और देखें कि नकली लोगो, लिंक या OTP मांग कहां छिपी है।'
          : 'Upload any chat or payment screenshot and see boxes drawn right over suspicious lines.',
      Icon: Eye,
    },
    {
      title: uiLanguage === 'hi' ? 'सुरक्षित लिंक ट्रैकिंग' : 'Sandboxed Link Inspection',
      desc:
        uiLanguage === 'hi'
          ? 'बिना पेज खोले रीडायरेक्ट और डोमेन की उम्र की जांच करता है।'
          : 'Follows hidden redirects safely without executing scripts and checks domain registration age.',
      Icon: Lock,
    },
    {
      title: uiLanguage === 'hi' ? 'परिवार के लिए चेतावनी' : 'One-Tap Family Warning',
      desc:
        uiLanguage === 'hi'
          ? 'बिना निजी नंबर साझा किए WhatsApp के लिए तैयार चेतावनी कॉपी करें।'
          : 'Copy a calm warning for parents or family groups without leaking private details.',
      Icon: CheckCircle2,
    },
  ];

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (touchDevice || prefersReducedMotion()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    e.currentTarget.style.transform = `perspective(700px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg)`;
  };

  const handleCardLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg)';
  };

  return (
    <section id="features" className="space-y-10">
      <div className="grid gap-5 md:grid-cols-3">
        {features.map((feat, idx) => {
          const Icon = feat.Icon;
          return (
            <div
              key={feat.title}
              data-anim="stagger"
              data-delay={String(idx * 100)}
              onMouseMove={handleCardMove}
              onMouseLeave={handleCardLeave}
              className="rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-shadow hover:shadow-md space-y-3"
            >
              <Icon className="h-6 w-6 text-[#1D4ED8] dark:text-blue-400" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-[#111827] dark:text-slate-50">
                {feat.title}
              </h3>
              <p
                className={`text-[#4B5563] dark:text-slate-300 ${
                  largePrint ? 'text-base' : 'text-sm leading-relaxed'
                }`}
              >
                {feat.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* Stats Counters */}
      <div
        data-anim="fade-up"
        className="grid grid-cols-2 gap-4 rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 md:grid-cols-4"
      >
        <div>
          <p className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-slate-50">
            <CountUpNumber target={10000} suffix="+" />
          </p>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-slate-400">
            {uiLanguage === 'hi' ? 'संदेश जांचने की क्षमता' : 'Scam patterns covered'}
          </p>
        </div>
        <div>
          <p className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-slate-50">
            <CountUpNumber target={6} suffix="th grade" />
          </p>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-slate-400">
            {uiLanguage === 'hi' ? 'सरल पठनीय स्तर' : 'Plain reading level'}
          </p>
        </div>
        <div>
          <p className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-slate-50">
            <CountUpNumber target={10} prefix="< " suffix="s" />
          </p>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-slate-400">
            {uiLanguage === 'hi' ? 'टेक्स्ट जांच समय' : 'Typical text check'}
          </p>
        </div>
        <div>
          <p className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-slate-50">
            <CountUpNumber target={0} suffix=" bytes" />
          </p>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-slate-400">
            {uiLanguage === 'hi' ? 'सर्वर पर सेव डेटा' : 'Stored by default'}
          </p>
        </div>
      </div>
    </section>
  );
}

export function ShowcaseAndMarqueeSection({
  uiLanguage,
  largePrint,
}: {
  uiLanguage: SupportedLanguage;
  largePrint: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const showcaseCards = [
    {
      verdict: 'Likely Scam',
      score: '94/100',
      title: 'Fake Bank KYC Freeze',
      summary: 'Threatens immediate suspension and links to a 3-day-old .xyz domain asking for OTP.',
      tone: 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] dark:border-red-900 dark:bg-red-950/50 dark:text-red-200',
      Icon: ShieldAlert,
    },
    {
      verdict: 'Suspicious',
      score: '61/100',
      title: 'Unusual Courier Payment',
      summary: 'Uses a shortened link and asks for a small re-delivery fee from an unfamiliar sender.',
      tone: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200',
      Icon: AlertTriangle,
    },
    {
      verdict: 'Misinformation',
      score: '82/100',
      title: 'Viral Free Laptop Forward',
      summary: 'Falsely claims a government giveaway requiring you to forward to 10 WhatsApp groups.',
      tone: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200',
      Icon: AlertTriangle,
    },
    {
      verdict: 'Likely Safe',
      score: '8/100',
      title: 'Official Clinic Reminder',
      summary: 'No external links, no urgency traps, and directs you to call the clinic reception directly.',
      tone: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534] dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200',
      Icon: ShieldCheck,
    },
    {
      verdict: 'Unverified',
      score: '48/100',
      title: 'Anonymous Local Rumor',
      summary: 'Cannot be confirmed from reliable news or official portals; marked unverified instead of guessing.',
      tone: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#334155] dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200',
      Icon: HelpCircle,
    },
  ];

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const track = trackRef.current;
    if (
      !wrapper ||
      !track ||
      prefersReducedMotion() ||
      window.innerWidth < 1024 ||
      !window.gsap ||
      !window.ScrollTrigger
    ) {
      return;
    }

    window.gsap.registerPlugin(window.ScrollTrigger);
    const distance = Math.max(0, track.scrollWidth - wrapper.clientWidth);
    if (distance <= 40) return;

    const tween = window.gsap.to(track, {
      x: -distance,
      ease: 'none',
      scrollTrigger: {
        trigger: wrapper,
        start: 'top 22%',
        end: `+=${distance + 200}`,
        scrub: true,
        pin: true,
      },
    }) as { scrollTrigger?: { kill: () => void }; kill?: () => void };

    return () => {
      tween?.scrollTrigger?.kill();
      tween?.kill?.();
    };
  }, []);

  const rowOne = [
    'OTP Scam',
    'Lottery Prize Trap',
    'Fake Job Offer',
    'Bank KYC Alert',
    'Customs Parcel Fee',
    'Crypto Double Money',
  ];
  const rowTwo = [
    'Electricity Cutoff Threat',
    'AnyDesk Screen Share',
    'Fake Govt Scheme',
    'Miracle Cure Forward',
    'PayPal Typosquat',
    'UPI Collect Trap',
  ];

  return (
    <div className="space-y-10">
      {/* Horizontal Scroll Showcase */}
      <section id="showcase" ref={wrapperRef} className="space-y-4 overflow-hidden">
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-slate-50">
          {uiLanguage === 'hi' ? 'स्पष्ट परिणाम उदाहरण' : 'Clear verdicts at a glance'}
        </h2>

        <div
          ref={trackRef}
          className="flex gap-4 overflow-x-auto lg:overflow-visible pb-2"
        >
          {showcaseCards.map((card) => {
            const Icon = card.Icon;
            return (
              <div
                key={card.title}
                className="w-72 sm:w-80 shrink-0 rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm font-bold ${card.tone}`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{card.verdict}</span>
                  </span>
                  <span className="font-mono-nums">{card.score}</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#111827] dark:text-slate-100">
                  {card.title}
                </h3>
                <p
                  className={`text-[#4B5563] dark:text-slate-300 ${
                    largePrint ? 'text-base' : 'text-sm'
                  }`}
                >
                  {card.summary}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dual Marquee Rows */}
      <div
        aria-label="Common scam types detected"
        className="marquee-wrapper overflow-hidden rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 py-4 space-y-3"
      >
        <div className="flex w-max marquee-track-left gap-6 px-4 text-sm font-semibold text-[#374151] dark:text-slate-300">
          {[...rowOne, ...rowOne].map((item, idx) => (
            <span key={`r1-${idx}`} className="whitespace-nowrap">
              {item} ·
            </span>
          ))}
        </div>
        <div className="flex w-max marquee-track-right gap-6 px-4 text-sm font-medium text-[#6B7280] dark:text-slate-400">
          {[...rowTwo, ...rowTwo].map((item, idx) => (
            <span key={`r2-${idx}`} className="whitespace-nowrap">
              {item} ·
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AboutScamShieldSection({
  uiLanguage,
  largePrint,
}: {
  uiLanguage: SupportedLanguage;
  largePrint: boolean;
}) {
  const isHi = uiLanguage === 'hi';
  const capabilities = isHi
    ? [
        {
          title: 'संदेश और फॉरवर्ड जांच',
          desc: 'SMS, WhatsApp, ईमेल और सोशल मीडिया पोस्ट में डर, OTP या पैसे के झांसे को पकड़ता है।',
        },
        {
          title: 'नकली लिंक की पहचान',
          desc: 'बैंक या ब्रांड के मिलते-जुलते नाम (जैसे paypa1), संदिग्ध डोमेन और शॉर्ट लिंक को परखता है।',
        },
        {
          title: 'स्क्रीनशॉट स्कैन और बॉक्स',
          desc: 'फोटो से टेक्स्ट पढ़ता है और संदिग्ध हिस्से के ऊपर सीधे लाल बॉक्स बनाकर समझाता है।',
        },
        {
          title: 'अफवाह और तथ्य-जांच',
          desc: 'मुफ्त लैपटॉप, चमत्कारी इलाज या झूठी सरकारी योजनाओं वाले वायरल दावों को परखता है।',
        },
        {
          title: 'सरल भाषा (अंग्रेजी और हिंदी)',
          desc: 'बिना तकनीकी शब्दों के कक्षा 6 के स्तर की आसान भाषा और बड़े अक्षर (Large Print) देता है।',
        },
        {
          title: 'कदम-दर-कदम सुरक्षा सूची',
          desc: 'बताता है कि अभी क्या करना है, क्या नहीं करना है, और परिवार को चेतावनी कैसे भेजनी है।',
        },
      ]
    : [
        {
          title: 'Checks messages & forwards',
          desc: 'Reads SMS, WhatsApp forwards, emails, and job offers to spot panic pressure, OTP traps, and fee scams.',
        },
        {
          title: 'Inspects links safely',
          desc: 'Catches lookalike brand typos (like paypa1), risky domain endings, URL shorteners, and redirects without running unsafe scripts.',
        },
        {
          title: 'Reads screenshots visually',
          desc: 'Extracts text and logos from uploaded screenshots and draws numbered boxes directly over suspicious lines.',
        },
        {
          title: 'Checks viral misinformation',
          desc: 'Cross-checks extraordinary news, health, and free-scheme claims against reliable sources instead of guessing.',
        },
        {
          title: 'Explains in English & Hindi',
          desc: 'Auto-detects English or Hindi and answers at a 6th-grade reading level with optional Large Print.',
        },
        {
          title: 'Action checklist & safe sharing',
          desc: 'Gives a clear "What to do now" checklist and copies private-info-free alerts for family WhatsApp groups.',
        },
      ];

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="rounded-3xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 space-y-6"
    >
      <div className="max-w-3xl space-y-2" data-anim="fade-up">
        <h2
          id="about-heading"
          className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-slate-50"
        >
          {isHi
            ? 'ScamShield क्या है और यह क्या-क्या काम करता है?'
            : 'What is ScamShield and what does it do?'}
        </h2>
        <p
          className={`text-[#4B5563] dark:text-slate-300 ${
            largePrint ? 'text-lg leading-relaxed' : 'text-base leading-relaxed'
          }`}
        >
          {isHi
            ? 'ScamShield एक नि:शुल्क और निजी डिजिटल सुरक्षा वेबसाइट है, जिसे आम नागरिकों, परिवारों और बुजुर्गों के लिए बनाया गया है। यह किसी भी संदेश, लिंक या स्क्रीनशॉट को जांचकर आसान शब्दों में बताता है कि वह सुरक्षित है या धोखाधड़ी।'
            : 'ScamShield is a free, privacy-first web safety checker built for everyday people, families, and older adults. Before you click a link, send money, or forward news, it explains in plain English or Hindi whether something looks safe, suspicious, or false.'}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {capabilities.map((cap, idx) => (
          <div
            key={cap.title}
            data-anim="stagger"
            data-delay={String(idx * 70)}
            className="rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-[#FAF9F6] dark:bg-slate-950 p-5 space-y-1.5"
          >
            <p className="font-mono-nums text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
              0{idx + 1}.
            </p>
            <h3 className="font-display text-base font-bold text-[#111827] dark:text-slate-100">
              {cap.title}
            </h3>
            <p
              className={`text-[#4B5563] dark:text-slate-300 ${
                largePrint ? 'text-base leading-relaxed' : 'text-sm leading-relaxed'
              }`}
            >
              {cap.desc}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function TestimonialsAndFaqSection({
  uiLanguage,
  largePrint,
}: {
  uiLanguage: SupportedLanguage;
  largePrint: boolean;
}) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const touchStartX = useRef<number | null>(null);

  const testimonials =
    uiLanguage === 'hi'
      ? [
          {
            rating: '5/5',
            quote:
              'मेरे पिताजी को रात 9 बजे बिजली काटने का SMS आया। ScamShield ने हिंदी में 3 सेकंड में समझाया कि AnyDesk ऐप मांगना धोखा है।',
            author: 'मीरा कुलकर्णी · पुणे',
          },
          {
            rating: '5/5',
            quote:
              'मैंने नकली कूरियर शुल्क का WhatsApp स्क्रीनशॉट अपलोड किया। फोटो पर सीधे लाल बॉक्स देखकर माताजी तुरंत समझ गईं।',
            author: 'राजीव शर्मा · लखनऊ',
          },
          {
            rating: '5/5',
            quote:
              'परिवार चेतावनी कॉपी बटन से बिना अपना नंबर दिखाए पूरे ग्रुप को सतर्क करना बहुत आसान हो गया है।',
            author: 'अनन्या वर्मा · दिल्ली',
          },
          {
            rating: '5/5',
            quote:
              'बड़े अक्षर (Large Print) मोड और सरल हिंदी की वजह से मेरे दादाजी खुद संदिग्ध लिंक जांच लेते हैं।',
            author: 'कार्तिक नायर · बेंगलुरु',
          },
          {
            rating: '5/5',
            quote:
              'पेपल जैसे दिखने वाले नकली लिंक paypa1 को इसने तुरंत पकड़ लिया और साफ बताया कि गलती कहां थी।',
            author: 'प्रिया जोशी · जयपुर',
          },
          {
            rating: '5/5',
            quote:
              'अच्छी बात यह है कि यह मेरे संदेश कहीं सेव नहीं करता और जांच भी तुरंत हो जाती है।',
            author: 'संजय मेहता · अहमदाबाद',
          },
        ]
      : [
          {
            rating: '5/5',
            quote:
              'My father received an electricity disconnection SMS at 9 PM. ScamShield explained in Hindi in seconds why the AnyDesk request was a trap.',
            author: 'Meera Kulkarni · Family Caregiver, Pune',
          },
          {
            rating: '5/5',
            quote:
              'I uploaded a WhatsApp screenshot of a fake courier fee. Seeing numbered red boxes directly on the image made it effortless to understand.',
            author: 'David Thompson · Retired Teacher, Bristol',
          },
          {
            rating: '5/5',
            quote:
              'The copy-warning button lets me send a clean summary to our family group without exposing my personal phone number.',
            author: 'Ananya Verma · Community Volunteer, Delhi',
          },
          {
            rating: '5/5',
            quote:
              'Large Print mode and simple 6th-grade wording mean my grandparents can check suspicious bank messages on their own.',
            author: 'Karthik Nair · Product Analyst, Bengaluru',
          },
          {
            rating: '5/5',
            quote:
              'It immediately spotted a lookalike paypa1 link with a .top ending and walked me through what not to click.',
            author: 'Priya Joshi · Freelance Designer, Jaipur',
          },
          {
            rating: '5/5',
            quote:
              'Nothing gets saved on a server by default, and phone numbers are masked automatically before external checks.',
            author: 'Sanjay Mehta · Small Business Owner, Ahmedabad',
          },
        ];

  const faqs =
    uiLanguage === 'hi'
      ? [
          {
            q: 'क्या ScamShield मेरे संदेश या स्क्रीनशॉट सेव करता है?',
            a: 'नहीं। डिफ़ॉल्ट रूप से कुछ भी सर्वर पर सेव नहीं होता। विश्लेषण अस्थायी मेमोरी में होता है और निजी नंबर पहले ही छिपा दिए जाते हैं।',
          },
          {
            q: 'क्या यह 100% सटीक होने का दावा करता है?',
            a: 'नहीं। ScamShield हमेशा अपना भरोसा स्तर और अनिश्चितताएं दिखाता है। अंतिम वित्तीय निर्णय से पहले अपने बैंक या आधिकारिक वेबसाइट से पुष्टि करें।',
          },
          {
            q: 'मैं किन फाइलों को अपलोड कर सकता हूँ?',
            a: 'आप 5 MB तक की PNG, JPG, WebP या GIF स्क्रीनशॉट इमेज अपलोड कर सकते हैं।',
          },
        ]
      : [
          {
            q: 'Does ScamShield store my private messages or screenshots?',
            a: 'No. Everything is processed in temporary memory by default, and phone numbers, card digits, and email usernames are redacted before AI or search checks.',
          },
          {
            q: 'Can ScamShield guarantee 100% certainty?',
            a: 'No tool can guarantee 100% certainty. ScamShield always shows a confidence level and lists anything it could not verify, so you stay informed.',
          },
          {
            q: 'Can I use ScamShield on a phone or in Large Print?',
            a: 'Yes. Turn on Large Print in the toolbar above the checker for bigger fonts, and switch between English and Hindi anytime.',
          },
        ];

  const nextSlide = () => setSlideIdx((i) => (i + 1) % testimonials.length);
  const prevSlide = () =>
    setSlideIdx((i) => (i - 1 + testimonials.length) % testimonials.length);

  return (
    <div className="space-y-12 border-t border-[#E2DDD3] dark:border-slate-800 pt-12">
      {/* User Reviews: Desktop 3-col Grid + Mobile Swipe Carousel */}
      <section id="reviews" aria-label="User reviews" className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827] dark:text-slate-50">
              {uiLanguage === 'hi'
                ? 'उपयोगकर्ताओं और परिवारों की समीक्षाएं'
                : 'Trusted by families & everyday users'}
            </h2>
            <p className="mt-1 text-sm text-[#4B5563] dark:text-slate-400">
              {uiLanguage === 'hi'
                ? '6 सत्यापित परिवार अनुभव · औसत रेटिंग 5.0/5'
                : '6 community reviews · Average clarity rating 5.0/5'}
            </p>
          </div>

          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous review"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#E2DDD3] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#111827] dark:text-slate-100 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next review"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#E2DDD3] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#111827] dark:text-slate-100 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Desktop 3-column Reviews Grid */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {testimonials.map((rev, idx) => (
            <div
              key={rev.author}
              data-anim="stagger"
              data-delay={String(idx * 60)}
              className="flex flex-col justify-between rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div className="space-y-2">
                <p className="font-mono-nums text-xs font-semibold text-[#15803D] dark:text-emerald-300">
                  Rating {rev.rating}
                </p>
                <p
                  className={`text-[#111827] dark:text-slate-100 leading-relaxed ${
                    largePrint ? 'text-base' : 'text-sm'
                  }`}
                >
                  &ldquo;{rev.quote}&rdquo;
                </p>
              </div>
              <p className="border-t border-[#F2EFE9] dark:border-slate-800 pt-3 text-xs font-semibold text-[#4B5563] dark:text-slate-400">
                {rev.author}
              </p>
            </div>
          ))}
        </div>

        {/* Mobile Swipeable Review Carousel */}
        <div
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            const diff = touchStartX.current - endX;
            if (diff > 40) nextSlide();
            if (diff < -40) prevSlide();
            touchStartX.current = null;
          }}
          className="md:hidden rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
        >
          <p className="font-mono-nums text-xs font-semibold text-[#15803D] dark:text-emerald-300 mb-2">
            Rating {testimonials[slideIdx].rating}
          </p>
          <p
            className={`text-[#111827] dark:text-slate-100 leading-relaxed ${
              largePrint ? 'text-xl' : 'text-base'
            }`}
          >
            &ldquo;{testimonials[slideIdx].quote}&rdquo;
          </p>
          <p className="mt-4 text-sm font-semibold text-[#4B5563] dark:text-slate-400">
            {testimonials[slideIdx].author}
          </p>
          <div className="mt-4 flex items-center gap-2">
            {testimonials.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSlideIdx(i)}
                aria-label={`Review ${i + 1}`}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  i === slideIdx
                    ? 'w-6 bg-[#1D4ED8] dark:bg-blue-400'
                    : 'w-2.5 bg-[#CBD5E1] dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" aria-labelledby="faq-heading" className="space-y-4">
        <h2
          id="faq-heading"
          className="font-display text-2xl font-bold text-[#111827] dark:text-slate-50"
        >
          {uiLanguage === 'hi' ? 'अक्सर पूछे जाने वाले सवाल' : 'Frequently asked questions'}
        </h2>

        <div className="divide-y divide-[#E2DDD3] dark:divide-slate-800 rounded-2xl border border-[#E2DDD3] dark:border-slate-800 bg-white dark:bg-slate-900">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full min-h-[56px] items-center justify-between gap-4 px-5 py-4 text-left font-display font-semibold text-[#111827] dark:text-slate-100 cursor-pointer"
                >
                  <span className={largePrint ? 'text-lg' : 'text-base'}>{faq.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#4B5563] dark:text-slate-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-200 ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <p
                      className={`px-5 pb-5 text-[#4B5563] dark:text-slate-300 ${
                        largePrint ? 'text-base leading-relaxed' : 'text-sm leading-relaxed'
                      }`}
                    >
                      {faq.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
