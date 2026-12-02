import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searchPlaces } from '../../src/lib/placeSearch.ts';

const places = [
  { name: 'Starbucks Drive-Thru', area: 'Sai Mai', tags: ['coffee'], pinned: true },
  { name: 'ร้านกาแฟหน้าบ้าน', road: 'สายไหม 56', note: 'ขนมและกาแฟ' },
  { name: 'ตลาดวงศกร' },
];

test('blank search retains all places and their curated order', () => {
  assert.deepEqual(searchPlaces(places, '  '), places);
});
test('search matches English without case sensitivity and accepts multiple terms', () => {
  assert.deepEqual(searchPlaces(places, ' STARBUCKS coffee '), [places[0]]);
  assert.deepEqual(searchPlaces(places, 'coffee market'), []);
});
test('Thai search includes roads and notes while tolerating absent fields', () => {
  assert.deepEqual(searchPlaces(places, 'สายไหม 56'), [places[1]]);
  assert.deepEqual(searchPlaces(places, 'ขนม'), [places[1]]);
  assert.deepEqual(searchPlaces(places, 'วงศกร'), [places[2]]);
});
