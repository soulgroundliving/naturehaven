import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkedDate, placeCategoryLabel } from '../../src/lib/placesPresentation.ts';

test('uses the canonical admin verification date and tolerates older snapshots', () => {
  assert.equal(checkedDate({ checkedAt: '2026-11-01' }, '2026-10-01'), '2026-11-01');
  assert.equal(checkedDate(undefined, '2026-10-01'), '2026-10-01');
  assert.equal(checkedDate({ checkedAt: '2026-02-31' }, undefined), undefined);
  assert.equal(checkedDate({ checkedAt: 'not a date' }, '2026-11-01'), '2026-11-01');
  assert.equal(checkedDate(null, undefined), undefined);
});

test('known default labels localize, including currently empty owner categories', () => {
  assert.equal(placeCategoryLabel('food', '🍜 ร้านอาหาร', 'en'), 'Restaurants');
  assert.equal(placeCategoryLabel('pet', '🐾 อาบน้ำ-กรูมมิ่งสัตว์เลี้ยง', 'en'), 'Pet grooming');
  assert.equal(placeCategoryLabel('activity', '🎲 กิจกรรม / เที่ยวเล่น', 'th'), 'กิจกรรมและเที่ยวเล่น');
  assert.equal(placeCategoryLabel('service', '🔧 บริการ / ธุระ', 'en'), 'Services & errands');
});

test('does not erase owner-edited or custom category names or trust prototype keys', () => {
  assert.equal(placeCategoryLabel('food', '🍜 ร้านอาหารใกล้บ้าน', 'en'), 'ร้านอาหารใกล้บ้าน');
  assert.equal(placeCategoryLabel('custom', '🎨 เวิร์กช็อป', 'th'), 'เวิร์กช็อป');
  assert.equal(placeCategoryLabel('__proto__', 'หมวดใหม่', 'en'), 'หมวดใหม่');
});
