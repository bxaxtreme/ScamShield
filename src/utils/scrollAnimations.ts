/**
 * Lightweight IntersectionObserver reveal controller for:
 * data-anim="fade-up | slide-left | slide-right | zoom | stagger"
 * data-delay="100" (ms)
 * data-duration="500" (ms)
 * Adds class "is-visible" when entering viewport, respecting prefers-reduced-motion.
 */
export function observeScrollReveals(root: ParentNode = document): () => void {
  const elements = Array.from(root.querySelectorAll<HTMLElement>('[data-anim]'));
  if (elements.length === 0) return () => {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion || typeof IntersectionObserver === 'undefined') {
    for (const el of elements) {
      el.classList.add('is-visible');
    }
    return () => {};
  }

  for (const el of elements) {
    const delay = el.dataset.delay;
    const duration = el.dataset.duration;
    if (delay) {
      el.style.setProperty('--anim-delay', `${Number(delay)}ms`);
    }
    if (duration) {
      el.style.setProperty('--anim-duration', `${Number(duration)}ms`);
    }
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const target = entry.target as HTMLElement;
          target.classList.add('is-visible');
          observer.unobserve(target);
        }
      }
    },
    { threshold: 0.14, rootMargin: '0px 0px -36px 0px' }
  );

  for (const el of elements) {
    observer.observe(el);
  }

  return () => observer.disconnect();
}

export function isTouchPrimaryDevice(): boolean {
  if (typeof window === 'undefined') return true;
  return (
    window.matchMedia('(hover: none)').matches ||
    window.matchMedia('(pointer: coarse)').matches ||
    'ontouchstart' in window
  );
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
