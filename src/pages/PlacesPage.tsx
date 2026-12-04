import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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
const COPY = {
  label: { en: 'The Neighbourhood', th: 'ย่านของเรา' },
  headline: { en: 'Restaurants, cafés & local places around Nature Haven', th: 'ร้านอาหาร คาเฟ่ และสถานที่ใกล้เคียงในสายไหม' },
  intro: {
    en: 'Places we picked around Nature Haven in Sai Mai, Bangkok — the same picks Green shares on LINE.',
    th: 'ร้านและสถานที่ที่เราเลือกไว้รอบ ๆ Nature Haven ในย่านสายไหม กรุงเทพฯ — ชุดเดียวกับที่ Green แนะนำใน LINE',
  },
  all: { en: 'All', th: 'ทั้งหมด' },
  loading: { en: 'Loading the guide…', th: 'กำลังโหลดคู่มือย่าน…' },
  empty: { en: 'The guide is being put together — check back soon.', th: 'เรากำลังรวบรวมร้านในย่านนี้ อีกไม่นานจะได้เห็นกัน' },
  noResults: { en: 'There are no places in this category yet.', th: 'หมวดนี้ยังไม่มีร้านที่เราคัดไว้' },
  error: { en: 'The guide is temporarily unavailable. Please try again.', th: 'ตอนนี้โหลดคู่มือย่านไม่ได้ ลองใหม่อีกครั้ง' },
  retry: { en: 'Try again', th: 'ลองใหม่' },
  map: { en: 'Open map', th: 'เปิดแผนที่' },
  call: { en: 'Call', th: 'โทร' },
  recommended: { en: 'Our pick', th: 'เราเลือก' },
  filterLabel: { en: 'Filter neighbourhood places', th: 'เลือกหมวดหมู่สถานที่ใกล้เคียง' },
  filterHint: { en: 'Choose a category to narrow the list.', th: 'เลือกหมวดเพื่อดูเฉพาะที่สนใจ' },
  filterOpen: { en: 'Browse categories', th: 'ดูหมวดหมู่ทั้งหมด' },
  filterClose: { en: 'Close categories', th: 'ปิดหมวดหมู่' },
  resultCount: { en: 'places selected', th: 'แห่งที่เราเลือก' },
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
  const [filterOpen, setFilterOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [resultLimit, setResultLimit] = useState(PAGE_SIZE);
  const filterTriggerRef = useRef<HTMLButtonElement>(null);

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
  const visible = useMemo(() => {
    const list = active === 'all'
      ? categories.flatMap((category) => category.places)
      : (categories.find((category) => category.key === active)?.places ?? []);
    return searchPlaces([...list].sort((a, b) => Number(b.pinned) - Number(a.pinned)), query);
  }, [categories, active, query]);
  const shown = visible.slice(0, resultLimit);

  const loading = !feed && !failed;
  const showFeedEmpty = feed !== null && !failed && feed.count === 0;
  const showFilterEmpty = feed !== null && !failed && feed.count > 0 && visible.length === 0;

  useEffect(() => {
    if (!filterOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFilterOpen(false);
        window.requestAnimationFrame(() => filterTriggerRef.current?.focus());
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [filterOpen]);

  const selectCategory = (key: string) => {
    setActive(key);
    setResultLimit(PAGE_SIZE);
    setFilterOpen(false);
    window.requestAnimationFrame(() => { filterTriggerRef.current?.focus(); scrollToResults(); });
  };

  // A search can shrink a long list while the visitor is far down it.
  // Keep the first result below the sticky controls instead of at the old scroll position.
  const scrollToResults = () => {
    const anchor = document.getElementById('places-results');
    if (!anchor) return;
    const filterHeight = window.matchMedia('(max-width: 767px)').matches
      ? document.querySelector('.places-filter-shell')?.getBoundingClientRect().height ?? 0
      : 0;
    window.scrollTo({ top: Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - filterHeight - 80), behavior: 'instant' });
  };

  return (
    <JournalShell>
      <section className="frosted-page backdrop-blur-xl" aria-labelledby="places-heading">
        <div className="container-main py-8 md:py-20">
          <div className="max-w-3xl">
            <p className="section-label mb-3">{COPY.label[lang]}</p>
            <h1
              id="places-heading"
              className="font-sans font-medium sec-text text-[clamp(2.15rem,9vw,3.25rem)] leading-[1.08] tracking-[-0.025em] md:text-5xl lg:text-6xl"
              style={{ textWrap: 'balance' } as React.CSSProperties}
            >
              {COPY.headline[lang]}
            </h1>
            <p className="mt-4 max-w-2xl font-sans text-[15px] leading-7 font-light sec-text-70 md:mt-5 md:text-base">
              {COPY.intro[lang]}
            </p>
          </div>

          {categories.length > 0 && (
            <div
              className="places-filter-shell sticky top-16 z-20 -mx-4 mt-6 border-y sec-border px-4 py-3 backdrop-blur-xl md:static md:mx-0 md:mt-10 md:border-0 md:px-0 md:py-0"
              style={{ backgroundColor: 'var(--sec-bg)' }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-sans text-xs font-medium sec-text md:sr-only">{COPY.filterLabel[lang]}</p>
                  <p className="mt-1 hidden font-sans text-xs sec-text-60 md:block">{COPY.filterHint[lang]}</p>
                </div>
                <span className="shrink-0 font-sans text-[11px] sec-text-60" aria-live="polite">
                  {visible.length} {COPY.resultCount[lang]}
                </span>
              </div>

              <button
                ref={filterTriggerRef}
                type="button"
                aria-expanded={filterOpen}
                aria-controls="places-category-panel"
                onClick={() => setFilterOpen((open) => !open)}
                className="mt-3 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border sec-border px-4 py-2.5 text-left font-sans text-sm sec-text transition-colors hover:border-sage-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-green md:hidden"
              >
                <span>{categories.find((category) => category.key === active)?.label ?? COPY.all[lang]}</span>
                <span aria-hidden="true" className={`text-base transition-transform duration-200 ${filterOpen ? 'rotate-180' : ''}`}>⌄</span>
                <span className="sr-only">{filterOpen ? COPY.filterClose[lang] : COPY.filterOpen[lang]}</span>
              </button>

              <div
                id="places-category-panel"
                role="group"
                aria-label={COPY.filterLabel[lang]}
                aria-controls="places-list"
                className={`${filterOpen ? 'mt-3 grid' : 'hidden'} grid-cols-2 gap-2 md:mt-0 md:flex md:flex-wrap md:gap-2`}
              >
                <FilterChip label={COPY.all[lang]} active={active === 'all'} onClick={() => selectCategory('all')} />
                {categories.map((category) => (
                  <FilterChip
                    key={category.key}
                    label={category.label}
                    active={active === category.key}
                    onClick={() => selectCategory(category.key)}
                  />
                ))}
              </div>
              <label className="mt-4 block font-sans text-sm sec-text">
                {lang === 'th' ? 'ค้นหาชื่อร้านหรือย่าน' : 'Search places or neighbourhoods'}
                <input
                  type="search"
                  value={query}
                  onChange={(event) => { setQuery(event.target.value); setResultLimit(PAGE_SIZE); window.requestAnimationFrame(scrollToResults); }}
                  className="mt-2 min-h-11 w-full rounded-xl border sec-border bg-transparent px-4 py-2 text-base sec-text md:max-w-md"
                  placeholder={lang === 'th' ? 'เช่น กาแฟ สายไหม' : 'e.g. coffee, Sai Mai'}
                />
              </label>
            </div>
          )}

          <div id="places-results" />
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

          {showFeedEmpty && <p className="mt-10 font-sans text-sm sec-text-60" role="status">{COPY.empty[lang]}</p>}
          {showFilterEmpty && <p className="mt-10 font-sans text-sm sec-text-60" role="status">{query.trim() ? (lang === 'th' ? 'ไม่พบสถานที่ที่ตรงกับคำค้น ลองใช้คำสั้นลงหรือเปลี่ยนหมวด' : 'No places match your search. Try fewer words or another category.') : COPY.noResults[lang]}</p>}

          {feed !== null && visible.length > 0 && (
            <>
              <div className="mb-3 mt-6 flex items-baseline justify-between gap-3 md:mb-0 md:mt-12" aria-live="polite">
                <p className="font-sans text-sm sec-text-70">{lang === 'th' ? `แสดง ${shown.length} จาก ${visible.length} แห่ง` : `Showing ${shown.length} of ${visible.length} places`}</p>
                <p className="hidden font-sans text-xs sec-text-55 md:block">{COPY.filterHint[lang]}</p>
              </div>
              <div
                id="places-list"
                className="grid grid-cols-1 gap-3 sm:gap-4 md:mt-5 md:grid-cols-2 md:gap-5 lg:grid-cols-3 lg:gap-6"
              >
                {shown.map((place, index) => <PlaceCard key={`${place.name}-${index}`} place={place} lang={lang} id={`place-${index}`} />)}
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

          <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border sec-border bg-pure-white/10 p-5 backdrop-blur-sm sm:flex-row sm:items-center md:mt-14 md:p-7">
            <div>
              <p className="font-sans text-[15px] font-medium sec-text">{COPY.residenceCtaTitle[lang]}</p>
              <p className="mt-1 font-sans text-sm font-light sec-text-70">{COPY.residenceCtaBody[lang]}</p>
            </div>
            <Link
              to="/residence"
              className="inline-flex min-h-11 flex-none items-center justify-center rounded-full bg-sage-green px-6 py-2.5 font-sans text-xs uppercase tracking-[0.1em] text-pure-white transition-opacity duration-300 hover:opacity-85"
            >
              {TR.about.aboutButton[lang]}
            </Link>
          </div>
        </div>
      </section>
    </JournalShell>
  );
};

const FilterChip: React.FC<{ label: string; active: boolean; onClick: () => void }> = ({ label, active, onClick }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`min-h-11 min-w-0 rounded-xl border px-3 py-2 font-sans text-xs leading-5 transition-colors duration-200 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-green md:min-h-11 md:shrink-0 md:rounded-full md:px-4 md:py-1.5 ${
      active ? 'border-sage-green bg-sage-green text-pure-white' : 'sec-border sec-text-70 hover:border-sage-green/60'
    }`}
  >
    {label}
  </button>
);

const PlaceCard: React.FC<{ place: Place; lang: Lang; id: string }> = ({ place, lang, id }) => {
  const loc = place.road || place.area;
  const telHref = place.tel?.replace(/[^\d+]/g, '');
  return (
    <article id={id} tabIndex={-1} className="group relative flex min-w-0 scroll-mt-72 flex-col rounded-2xl border sec-border bg-pure-white/10 p-4 backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lg focus:outline focus:outline-2 focus:outline-offset-4 focus:outline-sage-green md:scroll-mt-24 md:rounded-xl md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-sans text-[1.08rem] font-medium leading-snug sec-text md:text-lg">{place.name}</h2>
          {place.note && <p className="mt-1 line-clamp-2 font-sans text-[13px] leading-5 font-light sec-text-70">{place.note}</p>}
        </div>
        {place.pinned && (
          <span className="shrink-0 rounded-full bg-sage-green/15 px-2 py-1 font-sans text-[10px] uppercase tracking-[0.08em] text-sage-green">
            {COPY.recommended[lang]}
          </span>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-y-2 font-sans text-[13px] leading-5 sec-text-70 sm:grid-cols-2 sm:gap-x-3">
        {loc && <Row icon="📍" label={lang === 'th' ? 'ย่าน' : 'Area'} v={loc} />}
        {place.dist && <Row icon="↗" label={lang === 'th' ? 'ระยะหรือเวลาเดินทางโดยประมาณ' : 'Approximate distance or travel time'} v={place.dist} />}
        {place.hours && <Row icon="🕒" label={lang === 'th' ? 'เวลา' : 'Hours'} v={place.hours} />}
        {place.price && <Row icon="💵" label={lang === 'th' ? 'ราคา' : 'Price'} v={place.price} />}
      </dl>
      {place.lastVerified && <p className="mt-3 font-sans text-xs sec-text-60">{lang === 'th' ? 'ข้อมูลตรวจล่าสุด: ' : 'Last checked: '}{place.lastVerified}</p>}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {place.mapUrl && (
          <a
            href={place.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${COPY.map[lang]} — ${place.name}`}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-sage-green px-4 py-2 font-sans text-[11px] uppercase tracking-[0.1em] text-pure-white transition-opacity duration-200 hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-green"
          >
            {COPY.map[lang]}
          </a>
        )}
        {place.tel && telHref && (
          <a
            href={`tel:${telHref}`}
            aria-label={`${COPY.call[lang]} — ${place.name}`}
            className="inline-flex min-h-11 items-center justify-center rounded-full border sec-border px-4 py-2 font-sans text-[11px] uppercase tracking-[0.1em] sec-text transition-colors duration-200 hover:border-sage-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-green"
          >
            {COPY.call[lang]}
          </a>
        )}
      </div>
    </article>
  );
};

const Row: React.FC<{ icon: string; label: string; v: string }> = ({ icon, label, v }) => (
  <div className="flex min-w-0 items-start gap-2">
    <dt className="sr-only">{label}</dt>
    <dd className="flex min-w-0 gap-2"><span aria-hidden="true" className="flex-none">{icon}</span><span className="truncate">{v}</span></dd>
  </div>
);

export default PlacesPage;
