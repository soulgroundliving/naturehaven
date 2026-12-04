import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { allowsAnalytics } from '../../src/lib/analyticsConsent.ts';
import { parsePlacesSnapshot, serializePlacesSnapshot, capturePlacesSnapshot, initialPlacesSnapshot } from '../../src/lib/placesSnapshot.ts';

test('analytics is opt-in: absent, invalid, false and truthy strings do not grant permission', () => {
  for (const raw of [null, '', 'broken', '{}', '{"analytics":false}', '{"analytics":"true"}']) assert.equal(allowsAnalytics(raw), false);
  assert.equal(allowsAnalytics('{"analytics":true,"functional":true}'), true);
});
test('public feed snapshot safely round-trips script-like place names', () => {
  const value = { categories: [{ places: [{ name: '</script><script>alert(1)</script>\u2028' }] }] };
  const encoded = serializePlacesSnapshot(value);
  assert.equal(encoded.includes('<'), false);
  assert.deepEqual(parsePlacesSnapshot(encoded), value);
});
test('snapshot capture occurs before root replacement and rejects malformed or oversized data', () => {
  capturePlacesSnapshot({ getElementById: () => ({ textContent: '{"count":113}' }) });
  assert.deepEqual(initialPlacesSnapshot(), { count: 113 });
  assert.equal(parsePlacesSnapshot('{bad'), null);
  assert.equal(parsePlacesSnapshot('x'.repeat(1_000_001)), null);
});

// Guard the owner-confirmed source of truth against reintroducing the old
// blanket single-pet claim when marketing copy is edited.
test('public pet copy preserves case-by-case room-size policy and per-pet fee', () => {
  const facts = readFileSync(new URL('../../src/data/propertyFacts.ts', import.meta.url), 'utf8');
  assert.match(facts, /จำนวนสัตว์ขึ้นกับขนาดห้อง ทีมงานพิจารณารายกรณี/);
  assert.match(facts, /PET_FEE_MONTHLY = 500/);
  assert.doesNotMatch(facts, /1 ตัวต่อห้อง|one pet per room/);
  const article = readFileSync(new URL('../../src/content/journal/pets-at-home-25-sqm.ts', import.meta.url), 'utf8');
  assert.match(article, /10 มกราคม 2570/);
  assert.match(article, /สุนัข\/แมวได้ 1 ตัวในห้อง 20–80/);
});
