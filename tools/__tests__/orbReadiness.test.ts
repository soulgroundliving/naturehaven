import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldRequestOrb, heroHeadingOffset, initialOrbOpacity, initialOrbTargets } from '../../src/lib/orbReadiness.ts';

test('orb request waits for half-viewport remaining and handles tall heroes/deep links', () => {
  assert.equal(shouldRequestOrb({ top: 0, bottom: 800 }, 800), false);
  assert.equal(shouldRequestOrb({ top: -200, bottom: 600 }, 800), false);
  assert.equal(shouldRequestOrb({ top: -400, bottom: 400 }, 800), true);
  assert.equal(shouldRequestOrb({ top: -1200, bottom: 400 }, 800), true);
  assert.equal(shouldRequestOrb({ top: -1800, bottom: -1000 }, 800), true);
  assert.equal(shouldRequestOrb({ top: -400, bottom: 400 }, 0), false);
  assert.equal(shouldRequestOrb({ top: NaN, bottom: 0 }, 800), false);
});

test('late-mounted orb heading offset is invariant under scrolling', () => {
  const initial = heroHeadingOffset(250, 200, 0, 800);
  assert.equal(initial, -50);
  for (const scroll of [100, 400, 1200]) {
    assert.equal(heroHeadingOffset(250 - scroll, 200, -scroll, 800), initial);
  }
});

test('late visibility preserves Hero hiding and existing desktop-only footer fade', () => {
  assert.equal(initialOrbOpacity(10, 1200, 1000, false, 1), 0);
  assert.equal(initialOrbOpacity(-100, 900, 1000, false, 1), 1);
  assert.equal(initialOrbOpacity(-100, 800, 1000, false, 1), 1);
  assert.equal(initialOrbOpacity(-100, 500, 1000, false, 1), 0.25);
  assert.equal(initialOrbOpacity(-100, 500, 1000, false, 0.72), 0.18);
  assert.equal(initialOrbOpacity(-100, 200, 1000, false, 1), 0);
  assert.equal(initialOrbOpacity(-100, -100, 1000, false, 1), 0);
  assert.equal(initialOrbOpacity(-100, 0, 1000, true, 0.72), 0.72);
  assert.equal(initialOrbOpacity(-100, undefined, 1000, false, 0.72), 0.72);
});

test('deep-link scale/tilt initializes to the same section targets as scrolling', () => {
  assert.deepEqual(initialOrbTargets(1200, 4000, 1000), { scale: 1, tilt: 0 });
  assert.deepEqual(initialOrbTargets(500, 3000, 1000), { scale: 1, tilt: 0.14 });
  assert.deepEqual(initialOrbTargets(-2000, 500, 1000), { scale: 0.7, tilt: 0 });
  assert.deepEqual(initialOrbTargets(undefined, undefined, 1000), { scale: 1, tilt: 0 });
});
