import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Coffee, Dumbbell, Fuel, MapPin, Pill, ShoppingBasket, Ticket, Utensils, type LucideIcon } from 'lucide-react';
import JournalShell from '@/components/JournalShell';
import usePageMeta from '@/hooks/usePageMeta';
import { PROPERTY } from '@/data/propertyFacts';
import { useLanguage } from '@/contexts/LanguageContext';
import { TR } from '@/lib/translations';
import { searchPlaces } from '@/lib/placeSearch';
import { initialPlacesSnapshot, serializePlacesSnapshot } from '@/lib/placesSnapshot';

// Neighbourhood guide ("ไปไหนดี") — fetches the owner-curated ร้านแนะนำย่าน from the resident app's
// public /api/places feed (the SAME Firestore source the LINE bot reads → no data drift, and this
// site stays Firebase-free: just a fetch). Owner 2026-07-16, spec The_green_haven/tasks/strategy/28
// §1/§6. The endpoint is hardcoded (repo convention: static single-source consts, no env layer).
const PLACES_API = 'https://the-green-haven.vercel.app/api/places';
const FEED_TIMEOUT_MS = 10_000;
const PAGE_SIZE = 12;

interface Place {
  name: string; area?: string; dist?: string; hours?: string; price?: string;
  tel?: string; mapUrl?: string; note?: string; tags?: string[]; pinned?: boolean;
  road?: string; lastVerified?: string;
}
interface Category { key: string; label: string; order: number; places: Place[] }
interface Feed { categories: Category[]; count: number; generatedAt: string }
const EMPTY_CATEGORIES: Category[] = [];

type Lang = 'en' | 'th';
// Keep the owner's feed and category keys intact; present the category names
// without decorative emoji, using the site's bilingual editorial vocabulary.
const CATEGORY_LABELS: Record<string, Record<Lang, string>> = {
  food: { th: 'ร้านอาหาร', en: 'Restaurants' },
  foodhub: { th: 'ย่านของกิน', en: 'Food destinations' },
  cafe: { th: 'คาเฟ่และของหวาน', en: 'Cafés & desserts' },
  market: { th: 'ตลาดและของใช้', en: 'Markets & essentials' },
  health: { th: 'ร้านยาและคลินิก', en: 'Pharmacies & clinics' },
  sport: { th: 'กีฬาและฟิตเนส', en: 'Sports & fitness' },
  lifestyle: { th: 'ไลฟ์สไตล์', en: 'Lifestyle' },
  fuel: { th: 'ปั๊มน้ำมันและชาร์จ EV', en: 'Fuel & EV charging' },
};
const CATEGORY_ICONS: Record<string, LucideIcon> = {
  food: Utensils, foodhub: MapPin, cafe: Coffee, market: ShoppingBasket,
  health: Pill, sport: Dumbbell, lifestyle: Ticket, fuel: Fuel,
};
const categoryLabel = (category: Category, lang: Lang) => CATEGORY_LABELS[category.key]?.[lang] ?? category.label;
const COPY = {
  label: { en: 'The Neighbourhood', th: 'ย่านของเรา' },
  headline: { en: 'Your everyday neighbourhood', th: 'ย่านที่ใช้ชีวิตได้จริง' },
  intro: {
    en: 'Restaurants, cafés and everyday places around Nature Haven in Sai Mai — selected by our team.',
    th: 'ร้านอาหาร คาเฟ่ และสถานที่รอบ Nature Haven ในสายไหม ที่ทีมงานเลือกไว้ให้',
  },
  loading: { en: 'Loading the guide…', th: 'กำลังโหลดคู่มือย่าน…' },
  empty: { en: 'The guide is being put together — check back soon.', th: 'เรากำลังรวบรวมร้านในย่านนี้ อีกไม่นานจะได้เห็นกัน' },
  noResults: { en: 'There are no places in this category yet.', th: 'หมวดนี้ยังไม่มีร้านที่เราคัดไว้' },
  error: { en: 'The guide is temporarily unavailable. Please try again.', th: 'ตอนนี้โหลดคู่มือย่านไม่ได้ ลองใหม่อีกครั้ง' },
  retry: { en: 'Try again', th: 'ลองใหม่' },
  map: { en: 'Open map', th: 'เปิดแผนที่' },
  call: { en: 'Call', th: 'โทร' },
  recommended: { en: 'Our pick', th: 'เราเลือก' },
  filterLabel: { en: 'Filter neighbourhood places', th: 'เลือกหมวดหมู่สถานที่ใกล้เคียง' },
  source: {
    en: 'Distances, travel times and prices are approximate. Check the route and call ahead to confirm opening hours.',
    th: 'ระยะทาง เวลาเดินทาง และราคาเป็นข้อมูลประมาณ · ตรวจเส้นทางและโทรเช็กเวลาเปิดก่อนไป',
  },
  residenceCtaTitle: { en: 'Curious about the residence itself?', th: 'อยากรู้จักตัวห้องพักด้วยไหม?' },
  residenceCtaBody: {
    en: 'Room facts, pricing by floor, and what the rent covers — all in one place.',
    th: 'ข้อมูลห้อง ราคาตามชั้น และสิ่งที่ค่าเช่าครอบคลุม รวมไว้ในที่เดียว',
  },
};

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null
);

const textValue = (value: unknown): string | undefined => (
  typeof value === 'string' && value.trim() ? value.trim() : undefined
);

const safeHttpUrl = (value: unknown): string | undefined => {
  const text = textValue(value);
  if (!text) return undefined;
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
};

const toPlace = (value: unknown): Place | null => {
  if (!isRecord(value)) return null;
  const name = textValue(value.name);
  if (!name) return null;
  const tags = Array.isArray(value.tags)
    ? value.tags.filter((tag): tag is string => typeof tag === 'string' && Boolean(tag.trim())).map(tag => tag.trim())
    : undefined;
  return {
    name,
    area: textValue(value.area),
    dist: textValue(value.dist),
    hours: textValue(value.hours),
    price: textValue(value.price),
    tel: textValue(value.tel),
    mapUrl: safeHttpUrl(value.mapUrl),
    note: textValue(value.note),
    tags: tags?.length ? tags : undefined,
    pinned: value.pinned === true ? true : undefined,
    road: textValue(value.road),
    lastVerified: textValue(value.lastVerified),
  };
};

const normalizeFeed = (value: unknown): Feed => {
  if (!isRecord(value) || !Array.isArray(value.categories)) {
    throw new Error('Unexpected places feed shape');
  }

  const categories = value.categories.flatMap((rawCategory, index): Category[] => {
    if (!isRecord(rawCategory) || typeof rawCategory.key !== 'string' || typeof rawCategory.label !== 'string') {
      return [];
    }
    const places = Array.isArray(rawCategory.places)
      ? rawCategory.places.flatMap((rawPlace) => {
        const place = toPlace(rawPlace);
        return place ? [place] : [];
      })
      : [];
    if (!places.length) return [];
    return [{
      key: rawCategory.key,
      label: rawCategory.label,
      order: typeof rawCategory.order === 'number' ? rawCategory.order : index,
      places,
    }];
  }).sort((a, b) => a.order - b.order);

  const count = categories.reduce((sum, category) => sum + category.places.length, 0);
  return {
    categories,
    count,
    generatedAt: textValue(value.generatedAt) ?? '',
  };
};

const PlacesPage: React.FC = () => {
  const { lang } = useLanguage();
  const [feed, setFeed] = useState<Feed | null>(() => {
    try { const value = initialPlacesSnapshot(); return value ? normalizeFeed(value) : null; } catch { return null; }
  });
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState('all');
  const [retryKey, setRetryKey] = useState(0);
  const [query, setQuery] = useState('');
  const [resultLimit, setResultLimit] = useState(PAGE_SIZE);
  const searchRef = useRef<HTMLInputElement>(null);

  usePageMeta({
    title: lang === 'th' ? 'ร้านอาหาร คาเฟ่ และสถานที่ใกล้เคียงสายไหม | Nature Haven' : 'Sai Mai Restaurants, Cafés & Local Guide | Nature Haven',
    description: lang === 'th'
      ? 'คู่มือร้านอาหาร คาเฟ่ ตลาด ร้านยา และสถานที่ใกล้เคียง Nature Haven ในสายไหม กรุงเทพฯ พร้อมลิงก์แผนที่'
      : 'A practical guide to restaurants, cafés, markets, pharmacies, and local places around Nature Haven in Sai Mai, Bangkok, with map links',
    canonical: `${PROPERTY.url}/places`,
  });

  useEffect(() => {
    const ac = new AbortController();
    let disposed = false;
    const timeout = window.setTimeout(() => ac.abort(), FEED_TIMEOUT_MS);

    fetch(PLACES_API, { signal: ac.signal })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<unknown>;
      })
      .then((value) => {
        if (disposed) return;
        setFeed(normalizeFeed(value));
        setFailed(false);
      })
      .catch(() => {
        if (!disposed) {
          setFailed(true);
        }
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      ac.abort();
    };
  }, [retryKey]);

  const categories = feed?.categories ?? EMPTY_CATEGORIES;
  const selectedCategory = categories.find(category => category.key === active);
  const categoryByPlace = useMemo(() => new Map(categories.flatMap(category => category.places.map(place => [place, category] as const))), [categories]);
  const visible = useMemo(() => {
    const list = active === 'all'
      ? categories.flatMap((category) => category.places)
      : (categories.find((category) => category.key === active)?.places ?? []);
    return searchPlaces([...list].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))), query);
  }, [categories, active, query]);
  const shown = visible.slice(0, resultLimit);

  const loading = !feed && !failed;
  const showFeedEmpty = feed !== null && !failed && feed.count === 0;
  const showFilterEmpty = feed !== null && !failed && feed.count > 0 && visible.length === 0;

  const selectCategory = (key: string) => {
    setActive(key);
    setResultLimit(PAGE_SIZE);
  };

  return (
    <JournalShell>
      <section className="frosted-page backdrop-blur-xl" aria-labelledby="places-heading">
        <div className="container-main py-8 md:py-20">
          <div className="max-w-3xl">
            <p className="section-label mb-3">{COPY.label[lang]}</p>
            <h1
              id="places-heading"
              className="font-sans font-medium sec-text text-[clamp(1.9rem,7vw,3.25rem)] leading-[1.2] tracking-[-0.025em] md:text-5xl"
              style={{ textWrap: 'balance' } as React.CSSProperties}
            >
              {COPY.headline[lang]}
            </h1>
            <p className="mt-4 max-w-2xl font-sans text-[15px] leading-7 font-light sec-text-70 md:mt-5 md:text-base">
              {COPY.intro[lang]}
            </p>
          </div>

          {categories.length > 0 && (
            <div className="places-filter-shell mt-6 rounded-xl border sec-border card-surface p-3 md:sticky md:top-16 md:z-20 md:mt-8 md:p-4 md:backdrop-blur-xl" style={{ backgroundColor: 'var(--sec-bg)' }}>
              <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_240px] md:gap-3">
                <label className="block min-w-0">
                  <span className="sr-only">{lang === 'th' ? 'ค้นหาชื่อร้าน ย่าน หรือคำแนะนำ' : 'Search names, neighbourhoods or recommendations'}</span>
                  <input ref={searchRef} type="search" value={query}
                    onChange={event => { setQuery(event.target.value); setResultLimit(PAGE_SIZE); }}
                    className="min-h-11 w-full rounded-lg border sec-border bg-transparent px-4 py-2 font-sans text-base sec-text placeholder:text-[color:var(--sec-text-80)] placeholder:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-green"
                    placeholder={lang === 'th' ? 'ค้นหาร้านหรือย่าน' : 'Search places or areas'}
                    aria-controls="places-results" />
                </label>
                <label className="block min-w-0">
                  <span className="sr-only">{COPY.filterLabel[lang]}</span>
                  <select value={active} onChange={event => selectCategory(event.target.value)} aria-controls="places-results"
                    className="min-h-11 w-full rounded-lg border sec-border bg-transparent px-3 py-2 font-sans text-sm sec-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-green">
                    <option value="all" className="bg-pure-white text-dark-charcoal">{lang === 'th' ? 'ทุกหมวดหมู่' : 'All categories'}</option>
                    {categories.map(category => <option key={category.key} value={category.key} className="bg-pure-white text-dark-charcoal">{categoryLabel(category, lang)} ({category.places.length})</option>)}
                  </select>
                </label>
              </div>
            </div>
          )}

          <div id="places-results" className="scroll-mt-24 md:scroll-mt-36">
          {feed && <script id="nh-places-snapshot" type="application/json" dangerouslySetInnerHTML={{ __html: serializePlacesSnapshot(feed) }} />}
          {loading && <div className="mt-10 min-h-[70vh]" role="status" aria-live="polite"><p className="font-sans text-sm sec-text-60">{COPY.loading[lang]}</p><div aria-hidden="true" className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-64 rounded-2xl border sec-border card-surface" />)}</div></div>}

          {failed && (
            <div className="mt-10 flex flex-col items-start gap-3 rounded-2xl border sec-border bg-pure-white/10 p-5 sm:flex-row sm:items-center" role="alert">
              <p className="font-sans text-sm sec-text-70">{feed ? (lang === 'th' ? 'อัปเดตคู่มือไม่ได้ กำลังแสดงข้อมูลที่บันทึกไว้' : 'Could not refresh the guide. Showing saved information.') : COPY.error[lang]}</p>
              <button
                type="button"
                onClick={() => { setFailed(false); setRetryKey((key) => key + 1); }}
                className="min-h-11 rounded-full border sec-border px-5 py-2 font-sans text-xs sec-text transition-colors hover:border-sage-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-green"
              >
                {COPY.retry[lang]}
              </button>
            </div>
          )}

          {(query || active !== 'all') && <button type="button" onClick={() => { setQuery(''); setActive('all'); setResultLimit(PAGE_SIZE); searchRef.current?.focus(); }} className="mt-3 inline-flex min-h-11 items-center font-sans text-sm sec-text-70 underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sage-green">{lang === 'th' ? 'ล้างคำค้นและตัวกรอง' : 'Clear search and filters'}</button>}
          {showFeedEmpty && <p className="mt-10 font-sans text-sm sec-text-60" role="status">{COPY.empty[lang]}</p>}
          {showFilterEmpty && <p className="mt-10 font-sans text-sm sec-text-60" role="status">{query.trim() ? (lang === 'th' ? 'ไม่พบสถานที่ที่ตรงกับคำค้น ลองใช้คำสั้นลงหรือเปลี่ยนหมวด' : 'No places match your search. Try fewer words or another category.') : COPY.noResults[lang]}</p>}

          {feed !== null && visible.length > 0 && (
            <>
              <div className="mb-3 mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 md:mb-0 md:mt-6" aria-live="polite">
                <p className="font-sans text-sm font-medium sec-text">{selectedCategory ? categoryLabel(selectedCategory, lang) : (lang === 'th' ? 'สำรวจทุกหมวด' : 'Explore all categories')}</p>
                <p className="font-sans text-sm sec-text-70">{lang === 'th' ? `แสดง ${shown.length} จาก ${visible.length} แห่ง` : `Showing ${shown.length} of ${visible.length} places`}</p>

              </div>
              <div
                id="places-list"
                className="grid grid-cols-1 items-start gap-3 md:mt-3 md:grid-cols-2 md:gap-5"
              >
                {shown.map((place, index) => <PlaceCard key={`${place.name}-${index}`} place={place} category={categoryByPlace.get(place)} lang={lang} id={`place-${index}`} />)}
              </div>
              {shown.length < visible.length && (
                <button
                  type="button"
                  aria-controls="places-list"
                  onClick={() => {
                    setResultLimit(resultLimit + PAGE_SIZE);
                    window.requestAnimationFrame(() => document.getElementById(`place-${resultLimit}`)?.focus());
                  }}
                  className="mx-auto mt-6 flex min-h-11 items-center rounded-full border sec-border px-6 py-2 font-sans text-sm sec-text"
                >
                  {lang === 'th' ? `ดูเพิ่มอีก ${Math.min(PAGE_SIZE, visible.length - shown.length)} แห่ง` : `Show ${Math.min(PAGE_SIZE, visible.length - shown.length)} more places`}
                </button>
              )}
              <p className="mt-8 font-sans text-xs leading-6 sec-text-55 md:mt-10">{COPY.source[lang]}</p>
            </>
          )}

          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border sec-border bg-pure-white/10 p-5 backdrop-blur-sm sm:flex-row sm:items-center md:mt-14 md:p-7">
            <div>
              <p className="font-sans text-[15px] font-medium sec-text">{COPY.residenceCtaTitle[lang]}</p>
              <p className="mt-1 font-sans text-sm font-light sec-text-70">{COPY.residenceCtaBody[lang]}</p>
            </div>
            <Link
              to="/residence"
              className="inline-flex min-h-11 flex-none items-center justify-center rounded-full border sec-border card-surface px-6 py-2.5 font-sans text-sm sec-text transition-opacity duration-300 hover:opacity-85"
            >
              {TR.about.aboutButton[lang]}
            </Link>
          </div>
        </div>
      </section>
    </JournalShell>
  );
};

const PlaceCard: React.FC<{ place: Place; category?: Category; lang: Lang; id: string }> = ({ place, category, lang, id }) => {
  const loc = place.road || place.area;
  const CategoryIcon = category && Object.hasOwn(CATEGORY_ICONS, category.key) ? CATEGORY_ICONS[category.key] : MapPin;
  const telHref = place.tel?.replace(/[^\d+]/g, '');
  const hasDetails = Boolean(place.note || place.hours || place.price || place.lastVerified || place.tags?.length || (place.road && place.area));
  return (
    <article id={id} tabIndex={-1} className="min-w-0 scroll-mt-24 rounded-xl border sec-border card-surface p-4 focus:outline focus:outline-2 focus:outline-offset-4 focus:outline-sage-green md:scroll-mt-36 md:p-5">
      {(category || place.pinned) && <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-sans text-xs sec-text-80">
        {category && <span className="inline-flex min-w-0 items-center gap-1.5"><CategoryIcon aria-hidden="true" strokeWidth={1.5} className="h-3.5 w-3.5 shrink-0" /><span>{categoryLabel(category, lang)}</span></span>}
        {place.pinned && <span className="font-medium">{COPY.recommended[lang]}</span>}
      </div>}
      <h2 className="min-w-0 break-words font-sans text-lg font-medium leading-snug sec-text">{place.name}</h2>
      {(loc || place.dist) && <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-sans text-sm leading-relaxed sec-text-80">
        {loc && <Row label={lang === 'th' ? 'ย่าน' : 'Area'} v={loc} />}
        {place.dist && <Row label={lang === 'th' ? 'ระยะหรือเวลาเดินทางโดยประมาณ' : 'Approximate distance or travel time'} v={place.dist} />}
      </dl>}
      {(place.mapUrl || (place.tel && telHref)) && <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
        {place.mapUrl && <a href={place.mapUrl} target="_blank" rel="noopener noreferrer" aria-label={COPY.map[lang] + ' — ' + place.name} className="inline-flex min-h-11 items-center gap-2 rounded-full border sec-border px-3 font-sans text-sm font-medium sec-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-green">{COPY.map[lang]} <span aria-hidden="true">↗</span></a>}
        {place.tel && telHref && <a href={'tel:' + telHref} aria-label={COPY.call[lang] + ' — ' + place.name} className="inline-flex min-h-11 items-center font-sans text-sm sec-text-70 underline decoration-current/30 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-green">{COPY.call[lang]}</a>}
      </div>}
      {hasDetails && <details className="group mt-2 border-t sec-border">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2 font-sans text-sm sec-text-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-green [&::-webkit-details-marker]:hidden">
          {lang === 'th' ? 'รายละเอียดและคำแนะนำ' : 'Details & recommendations'}<span aria-hidden="true" className="transition-transform group-open:rotate-180 motion-reduce:transition-none">⌄</span>
        </summary>
        <div className="pb-1 pt-2">
          {place.note && <p className="mb-3 whitespace-pre-line break-words font-sans text-sm leading-7 sec-text-80">{place.note}</p>}
          <dl className="space-y-2 font-sans text-sm leading-relaxed sec-text-70">
            {place.road && place.area && <Row label={lang === 'th' ? 'พื้นที่' : 'Neighbourhood'} v={place.area} showLabel />}
            {place.hours && <Row label={lang === 'th' ? 'เวลาเปิด' : 'Hours'} v={place.hours} showLabel />}
            {place.price && <Row label={lang === 'th' ? 'ราคาโดยประมาณ' : 'Approximate price'} v={place.price} showLabel />}
            {place.lastVerified && <Row label={lang === 'th' ? 'ข้อมูลตรวจล่าสุด' : 'Last checked'} v={place.lastVerified} showLabel />}
          </dl>
          {place.tags?.length ? <ul aria-label={lang === 'th' ? 'ลักษณะสถานที่' : 'Place tags'} className="mt-4 flex flex-wrap gap-2">{place.tags.map((tag, index) => <li key={tag + index} className="rounded-full border sec-border px-2.5 py-1 font-sans text-xs leading-5 sec-text-70">{tag}</li>)}</ul> : null}
        </div>
      </details>}
    </article>
  );
};

const Row: React.FC<{ label: string; v: string; showLabel?: boolean }> = ({ label, v, showLabel = false }) => (
  <div className="min-w-0">
    <dt className={showLabel ? 'text-xs sec-text-60' : 'sr-only'}>{label}</dt>
    <dd className="break-words">{v}</dd>
  </div>
);

export default PlacesPage;
