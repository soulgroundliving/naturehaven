import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startAnchorRequest, type AnchorStatus } from '../../src/lib/pendingAnchor.ts';

function harness(initial: number | null, moveImmediately = true) {
  let destination = initial;
  let position = 0;
  let changed = () => {};
  let intent = () => {};
  let frame = () => {};
  let deadline = () => {};
  const scrolls: number[] = [];
  const states: AnchorStatus[] = [];
  const disposed = { observer: 0, intent: 0, deadline: 0, frame: 0, scroll: 0 };
  const cancel = startAnchorRequest({
    readDestination: () => destination,
    readPosition: () => position,
    scroll: top => { scrolls.push(top); if (moveImmediately) position = top; },
    cancelScroll: () => { disposed.scroll++; },
    observe: callback => { changed = callback; return () => { disposed.observer++; }; },
    onIntent: callback => { intent = callback; return () => { disposed.intent++; }; },
    frame: callback => { frame = callback; return () => { disposed.frame++; }; },
    deadline: callback => { deadline = callback; return () => { disposed.deadline++; }; },
    status: state => states.push(state),
  });
  return {
    cancel, scrolls, states, disposed,
    destination: (value: number | null) => { destination = value; },
    position: (value: number) => { position = value; },
    change: () => changed(), tick: () => frame(), intent: () => intent(), expire: () => deadline(),
  };
}

test('a cold missing anchor is retained, then follows content inserted above it', () => {
  const h = harness(null);
  assert.deepEqual(h.states, ['waiting']);
  h.destination(800); h.change(); h.tick();
  assert.deepEqual(h.scrolls, [800]);
  h.destination(1200); h.change(); h.tick();
  assert.deepEqual(h.scrolls, [800, 1200]);
  h.change(); h.tick();
  assert.equal(h.scrolls.length, 2, 'unrelated DOM mutations must not restart scrolling');
  h.expire();
  assert.equal(h.states.at(-1), 'aligned');
  assert.equal(h.disposed.observer, 1);
  assert.equal(h.disposed.intent, 1);
  assert.equal(h.disposed.deadline, 1);
  assert.equal(h.disposed.scroll, 0, 'normal completion must allow its final smooth scroll to finish');
});

test('a present but unreached destination stays pending without restarting its animation', () => {
  const h = harness(12000, false);
  assert.deepEqual(h.states, ['waiting']);
  h.position(1315); h.tick(); h.tick();
  assert.deepEqual(h.scrolls, [12000]);
  assert.deepEqual(h.states, ['waiting'], 'progress polling must not repeatedly render the same notice');
  h.expire();
  assert.equal(h.states.at(-1), 'unavailable');
  assert.equal(h.disposed.scroll, 1, 'stop the failed owned animation rather than pulling the page after timeout');
  const arrived = harness(12000, false);
  arrived.position(11999); arrived.tick();
  assert.equal(arrived.states.at(-1), 'aligned');
  arrived.expire();
  assert.equal(arrived.disposed.scroll, 0, 'normal alignment must not be cancelled');
});

test('new user intent or superseding navigation cancels observers, timer and queued alignment', () => {
  const h = harness(800);
  h.destination(1200); h.change(); h.intent();
  assert.equal(h.states.at(-1), 'cancelled');
  assert.deepEqual(h.disposed, { observer: 1, intent: 1, deadline: 1, frame: 1, scroll: 1 });
  h.tick(); h.expire(); h.change(); h.cancel();
  assert.deepEqual(h.scrolls, [800]);
  assert.equal(h.states.filter(state => state === 'cancelled').length, 1);
  assert.equal(h.disposed.scroll, 1, 'explicit cancellation stops the already-issued smooth scroll exactly once');
  const replacement = harness(1600);
  assert.deepEqual(replacement.scrolls, [1600]);
  h.tick();
  assert.deepEqual(replacement.scrolls, [1600]);
  replacement.cancel();
});

test('cancelling before any alignment preserves the visitor\'s unrelated scrolling', () => {
  const h = harness(null);
  h.intent();
  assert.equal(h.disposed.scroll, 0);
  assert.equal(h.states.at(-1), 'cancelled');
});

test('missing or invalid destinations expire as retryable failures, never fake success', () => {
  for (const initial of [null, NaN, Infinity]) {
    const h = harness(initial);
    h.expire();
    assert.deepEqual(h.scrolls, []);
    assert.equal(h.states.at(-1), 'unavailable');
    assert.equal(h.disposed.observer, 1);
    h.destination(900); h.change(); h.tick();
    assert.deepEqual(h.scrolls, [], 'a timed-out request must not pull the page later');
  }
});
