import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BELOW_FOLD_DEADLINE_MS, createBelowFoldGate, shouldDeferBelowFold } from '../../src/lib/belowFoldReadiness.ts';

function harness(defer = true, hasFrames = true) {
  const frames = new Set<() => void>();
  const deadlines = new Set<() => void>();
  const intents = new Set<() => void>();
  const count = { frames: 0, deadlines: 0, intents: 0 };
  const schedule = (callbacks: Set<() => void>, key: keyof typeof count) => (callback: () => void) => {
    count[key]++;
    callbacks.add(callback);
    return () => { callbacks.delete(callback); };
  };
  const fire = (callbacks: Set<() => void>) => {
    for (const callback of [...callbacks]) { callbacks.delete(callback); callback(); }
  };
  const gate = createBelowFoldGate({
    shouldDefer: () => defer,
    frame: hasFrames ? schedule(frames, 'frames') : undefined,
    deadline: schedule(deadlines, 'deadlines'),
    onIntent: schedule(intents, 'intents'),
  });
  return { gate, frames, deadlines, intents, count, frame: () => fire(frames), deadline: () => fire(deadlines), intent: () => fire(intents) };
}

test('only first mobile top-level visits defer; no desktop, prerender or hash delay', () => {
  assert.equal(shouldDeferBelowFold({ mobile:true, prerendering:false, hash:'' }), true);
  assert.equal(shouldDeferBelowFold({ mobile:false, prerendering:false, hash:'' }), false);
  assert.equal(shouldDeferBelowFold({ mobile:true, prerendering:true, hash:'' }), false);
  assert.equal(shouldDeferBelowFold({ mobile:true, prerendering:false, hash:'#contact' }), false);
  const h = harness(false);
  assert.equal(h.gate.wait(), null);
  h.gate.afterCommit();
  assert.deepEqual(h.count, { frames:0, deadlines:0, intents:0 });
});

test('shares one promise and waits two frames after commit, not after render begins', async () => {
  const h = harness();
  const promise = h.gate.wait()!;
  let ready = false;
  void promise.then(() => { ready = true; });
  assert.equal(h.gate.wait(), promise);
  assert.deepEqual(h.count, { frames:0, deadlines:1, intents:1 });
  h.frame();
  assert.equal(ready, false);
  h.gate.afterCommit();
  h.gate.afterCommit(); // Strict Mode/repeated mounts do not create extra work
  assert.deepEqual(h.count, { frames:1, deadlines:1, intents:1 });
  h.frame();
  await Promise.resolve();
  assert.equal(ready, false);
  assert.equal(h.count.frames, 2);
  h.frame();
  await promise;
  assert.equal(ready, true);
  assert.equal(h.gate.wait(), null);
  assert.equal(h.frames.size + h.deadlines.size + h.intents.size, 0);
});

test('interaction resolves before the first frame or commit and cancels deadline/listeners', async () => {
  const h = harness();
  const promise = h.gate.wait()!;
  h.intent();
  await promise;
  h.gate.afterCommit();
  assert.equal(h.gate.wait(), null);
  assert.equal(h.frames.size + h.deadlines.size + h.intents.size, 0);
  assert.deepEqual(h.count, { frames:0, deadlines:1, intents:1 });
});

test('interaction and bounded timeout both cancel an in-flight animation frame', async () => {
  for (const release of ['intent','deadline'] as const) {
    const h = harness();
    const promise = h.gate.wait()!;
    h.gate.afterCommit();
    h.frame();
    assert.equal(h.frames.size, 1);
    h[release]();
    await promise;
    assert.equal(h.frames.size + h.deadlines.size + h.intents.size, 0);
    assert.equal(h.gate.wait(), null);
  }
  assert.ok(BELOW_FOLD_DEADLINE_MS > 0 && BELOW_FOLD_DEADLINE_MS <= 250);
});

test('deadline releases a hidden/no-rAF visitor and works even if shell never commits', async () => {
  for (const hasFrames of [true,false]) {
    const h = harness(true, hasFrames);
    const promise = h.gate.wait()!;
    if (!hasFrames) h.gate.afterCommit();
    h.deadline();
    await promise;
    assert.equal(h.frames.size + h.deadlines.size + h.intents.size, 0);
  }
});

test('late first lazy request after shell commit still waits its own two frames', async () => {
  const h = harness();
  h.gate.afterCommit();
  const promise = h.gate.wait()!;
  assert.equal(h.frames.size, 1);
  h.frame();
  h.frame();
  await promise;
  assert.equal(h.frames.size + h.deadlines.size + h.intents.size, 0);
});
