type Lang = 'en' | 'th';

type CategoryCopy = { source: string; th: string; en: string };
const CATEGORY_COPY: Record<string, CategoryCopy> = {
  food: { source: 'ร้านอาหาร', th: 'ร้านอาหาร', en: 'Restaurants' },
  foodhub: { source: 'แหล่งของกิน / ย่านกิน', th: 'ย่านของกิน', en: 'Food destinations' },
  cafe: { source: 'คาเฟ่ / ของหวาน', th: 'คาเฟ่และของหวาน', en: 'Cafés & desserts' },
  pet: { source: 'อาบน้ำ-กรูมมิ่งสัตว์เลี้ยง', th: 'อาบน้ำและกรูมมิ่งสัตว์เลี้ยง', en: 'Pet grooming' },
  market: { source: 'ตลาด / ของใช้', th: 'ตลาดและของใช้', en: 'Markets & essentials' },
  health: { source: 'ร้านยา / คลินิก', th: 'ร้านยาและคลินิก', en: 'Pharmacies & clinics' },
  sport: { source: 'กีฬา / ฟิตเนส', th: 'กีฬาและฟิตเนส', en: 'Sports & fitness' },
  lifestyle: { source: 'ไลฟ์สไตล์', th: 'ไลฟ์สไตล์', en: 'Lifestyle' },
  activity: { source: 'กิจกรรม / เที่ยวเล่น', th: 'กิจกรรมและเที่ยวเล่น', en: 'Activities & outings' },
  service: { source: 'บริการ / ธุระ', th: 'บริการและธุระ', en: 'Services & errands' },
  fuel: { source: 'ปั๊มน้ำมัน / ชาร์จ EV', th: 'ปั๊มน้ำมันและชาร์จ EV', en: 'Fuel & EV charging' },
};

/** Localize the known catalog defaults only. Custom admin labels remain authoritative. */
export function placeCategoryLabel(key: string, label: string, lang: Lang): string {
  const text = label.replace(/^[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D\s]+/u, '').trim();
  const copy = Object.hasOwn(CATEGORY_COPY, key) ? CATEGORY_COPY[key] : undefined;
  const comparable = (value: string) => value.normalize('NFC').replace(/\s+/g, '');
  return copy && (comparable(text) === comparable(copy.source) || text === copy.th)
    ? copy[lang]
    : text || label.trim() || key;
}

function validDate(value: unknown): string | undefined {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : undefined;
}

/** Read the owner's actual verification stamp (not the feed's generatedAt time). */
export function checkedDate(verification: unknown, legacy: unknown): string | undefined {
  const nested = verification && typeof verification === 'object' && 'checkedAt' in verification
    ? verification.checkedAt : undefined;
  return validDate(nested) ?? validDate(legacy);
}
