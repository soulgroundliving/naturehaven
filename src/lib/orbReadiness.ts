/** Geometry only: works identically for every visitor and is testable without WebGL. */
export function shouldRequestOrb(hero: { top: number; bottom: number }, viewportHeight: number): boolean {
  return Number.isFinite(hero.top) && Number.isFinite(hero.bottom) && viewportHeight > 0
    && Number.isFinite(viewportHeight) && hero.top < 0 && hero.bottom <= viewportHeight / 2 + 1;
}

/** Stable Hero-relative offset even when the scene first mounts mid-scroll. */
export function heroHeadingOffset(headingTop: number, headingHeight: number, heroTop: number, viewportHeight: number): number {
  return headingTop - heroTop + headingHeight / 2 - viewportHeight / 2;
}

/** Match the existing desktop footer fade; mobile deliberately keeps its orb. */
export function initialOrbOpacity(heroBottom: number, footerTop: number | undefined, viewportHeight: number, mobile: boolean, targetOpacity: number): number {
  if (heroBottom > 0) return 0;
  if (mobile || footerTop === undefined || viewportHeight <= 0) return targetOpacity;
  const fade = Math.min(1, Math.max(0, (viewportHeight * 0.8 - footerTop) / (viewportHeight * 0.6)));
  // Match the existing GSAP power1.out tween, not a linear fade.
  return targetOpacity * (1 - fade) ** 2;
}

export function initialOrbTargets(aboutTop: number | undefined, smartTop: number | undefined, viewportHeight: number): { scale: number; tilt: number } {
  if (smartTop !== undefined && smartTop <= viewportHeight / 2) return { scale: 0.7, tilt: 0 };
  if (aboutTop !== undefined && aboutTop <= viewportHeight / 2) return { scale: 1, tilt: 0.14 };
  return { scale: 1, tilt: 0 };
}
