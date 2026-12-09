import { test } from 'node:test';
import assert from 'node:assert/strict';
import Lenis from 'lenis';
import { scrollToTarget, stopScroll } from '../../src/lib/scrollTo.ts';

function cachedScroller() {
  let limit = 1315;
  const calls = [];
  return {
    calls,
    resize() { calls.push('resize'); limit = 12985; },
    scrollTo(top, options) { calls.push({ top: Math.min(top, limit), options }); },
  };
}

test('a newly mounted long page refreshes dimensions before a destination can be clamped', () => {
  const lenis = cachedScroller();
  scrollToTarget(12450, lenis);
  assert.deepEqual(lenis.calls, ['resize', { top: 12450, options: undefined }]);
});

test('cancellation stops the old tween even when resize already set the target to the actual position', () => {
  const previous = globalThis.window;
  const lenis = cachedScroller();
  let tweenRunning = true;
  Object.assign(lenis, {
    actualScroll: 6000,
    targetScroll: 12450,
    animatedScroll: 5900,
    velocity: 100,
    lastVelocity: 90,
    isLocked: true,
    isScrolling: 'smooth',
    animate: { stop() { tweenRunning = false; } },
    emit() {},
    internalReset: Lenis.prototype.internalReset,
    reset() { this.calls.push('reset'); Lenis.prototype.reset.call(this); },
    resize() { this.calls.push('resize'); this.animatedScroll = this.targetScroll = this.actualScroll; },
    scrollTo(top, options) {
      // Lenis checks equality before its immediate branch, leaving the old tween alive.
      if (top === this.targetScroll) return;
      if (options?.immediate) tweenRunning = false;
    },
  });
  try {
    globalThis.window = { scrollY: 6000 };
    stopScroll(lenis);
    assert.equal(tweenRunning, false);
    assert.deepEqual(lenis.calls, ['resize', 'reset']);
    assert.equal(lenis.targetScroll, 6000);
    assert.equal(lenis.velocity, 0);
    assert.equal(lenis.isLocked, false);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});

test('native cancellation holds both coordinates instantly instead of starting another smooth scroll', () => {
  const previous = globalThis.window;
  let received;
  try {
    globalThis.window = { scrollY: 700, scrollX: 3, scrollTo: value => { received = value; } };
    stopScroll(null);
    assert.deepEqual(received, { top: 700, left: 3, behavior: 'instant' });
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});
