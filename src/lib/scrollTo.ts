import type Lenis from 'lenis';

/**
 * Scroll to a target (element, or a numeric Y position like 0 for "top") using
 * Lenis when available, falling back to native smooth scroll otherwise.
 *
 * Lenis is intentionally skipped on touch-primary devices (see App.tsx's
 * matchMedia('(hover: none) and (pointer: coarse)') check) — every nav click
 * that called `lenisRef.current.scrollTo(...)` with no else branch silently
 * did nothing on mobile as a result (bug report 2026-07-09: "กดไปส่วนไหนก็ไม่
 * เลื่อน ค้างอยู่บนสุด"). This fallback closes that gap.
 */
export function scrollToTarget(target: Element | number, lenis: Lenis | null, offset = 0) {
  if (lenis) {
    // Lazy sections can outgrow Lenis's debounced dimensions before a click.
    // Refresh before it clamps this request against its cached scroll limit.
    lenis.resize();
    if (typeof target === 'number') lenis.scrollTo(target);
    // Lenis' type declares HTMLElement, but it only ever calls getBoundingClientRect
    // at runtime — any Element (what querySelector/getElementById return) works fine.
    else lenis.scrollTo(target as HTMLElement, { offset });
    return;
  }
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: 'smooth' });
    return;
  }
  const top = target.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top, behavior: 'smooth' });
}

/** Stop only an explicitly owned animation at the browser's current position. */
export function stopScroll(lenis: Lenis | null) {
  if (lenis) {
    lenis.resize();
    // scrollTo(current) can return before stopping the old tween. Use the
    // public lifecycle methods supported by the locked Lenis version too.
    const wasStopped = lenis.isStopped;
    lenis.stop();
    if (!wasStopped) lenis.start();
  } else {
    const top = window.scrollY;
    window.scrollTo({ top, left: window.scrollX, behavior: 'instant' });
  }
}
