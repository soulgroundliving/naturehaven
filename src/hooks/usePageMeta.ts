import { shareCards } from '@/data/shareCards';
import { useEffect } from 'react';

interface PageMeta {
  title: string;
  description: string;
  canonical: string;
  /** 'article' gives journal posts a proper social-share card (date +
   * section show up in LINE/Facebook previews). Defaults to 'website'. */
  ogType?: 'website' | 'article';
  publishedTime?: string;
  section?: string;
  /** Overrides the static shell's "index, follow" — use 'noindex, nofollow'
   * for pages not ready for search engines (e.g. a placeholder shell). */
  robots?: string;
}

// Homepage defaults to restore on unmount. Restoring the *captured previous*
// values is wrong on a direct journal-page load: the prerendered HTML already
// carries the journal tags, so "previous" IS the journal — navigating home
// then kept the journal title. The only route that sets no meta is the
// homepage, so restoring these constants is always correct.
const HOME_META = {
  title: 'Nature Haven | อพาร์ทเม้นท์สายไหม เลี้ยงสัตว์ได้',
  description:
    'Nature Haven ที่พักอาศัยในสายไหม กรุงเทพฯ อาคาร NEST เลี้ยงสัตว์ได้ทุกชั้น ห้อง 25.2 ตร.ม. มีระเบียงส่วนตัว ค่าเช่าเริ่มต้น 6,900 บาท/เดือน',
  canonical: 'https://naturehaven-living.vercel.app/',
  ogType: 'website',
  robots: 'index, follow',
} as const;

function setAttr(selector: string, attr: string, value: string | undefined): void {
  const el = document.head.querySelector(selector);
  if (el && value !== undefined) el.setAttribute(attr, value);
}

// article:published_time / article:section have no matching <meta> tag in
// the static index.html (homepage is never an article), so they must be
// created on apply and removed on restore — setAttr's "element must already
// exist" contract doesn't fit them.
function setArticleMeta(property: string, content: string | undefined): void {
  let el = document.head.querySelector(`meta[property="${property}"]`);
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('property', property);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function applyMeta({ title, description, canonical, ogType = 'website', publishedTime, section, robots = 'index, follow' }: PageMeta): void {
  const card = shareCards[new URL(canonical, HOME_META.canonical).pathname] ?? shareCards['/'];
  const ogImage = new URL(card.image, HOME_META.canonical).href;
  const imageAlt = 'Nature Haven — ' + card.label + ' (ภาพจำลองด้วย AI)';
  setAttr('meta[property="og:image:alt"]', 'content', imageAlt);
  setAttr('meta[name="twitter:image:alt"]', 'content', imageAlt);
  document.title = title;
  setAttr('meta[name="description"]', 'content', description);
  setAttr('meta[name="robots"]', 'content', robots);
  setAttr('link[rel="canonical"]', 'href', canonical);
  setAttr('meta[property="og:title"]', 'content', title);
  setAttr('meta[property="og:description"]', 'content', description);
  setAttr('meta[property="og:url"]', 'content', canonical);
  setAttr('meta[property="og:image"]', 'content', ogImage);
  setAttr('meta[property="og:type"]', 'content', ogType);
  setAttr('meta[name="twitter:title"]', 'content', title);
  setAttr('meta[name="twitter:description"]', 'content', description);
  setAttr('meta[name="twitter:image"]', 'content', ogImage);
  setArticleMeta('article:published_time', ogType === 'article' ? publishedTime : undefined);
  setArticleMeta('article:section', ogType === 'article' ? section : undefined);
}

/**
 * Per-route <head> management. The static index.html carries the homepage
 * defaults; journal routes override them here and restore the homepage
 * defaults on unmount. tools/prerender.mjs snapshots each route AFTER these
 * effects run, so crawlers see the per-article title/description/canonical.
 */
export default function usePageMeta(meta: PageMeta) {
  const { title, description, canonical, ogType, publishedTime, section, robots } = meta;
  useEffect(() => {
    applyMeta({ title, description, canonical, ogType, publishedTime, section, robots });
    return () => {
      applyMeta(HOME_META);
    };
  }, [title, description, canonical, ogType, publishedTime, section, robots]);
}

/** Inject or update a JSON-LD block for the lifetime of the page. Pass null to skip.
 * Prerendered routes already contain the same id; reuse it during hydration so
 * crawlers and client-rendered pages never get duplicate route schemas.
 */
export function useJsonLd(id: string, data: object | null) {
  useEffect(() => {
    if (!data) return;
    const existing = document.head.querySelector<HTMLScriptElement>(`script#${id}`);
    const script = existing ?? document.createElement('script');
    script.type = 'application/ld+json';
    script.id = id;
    script.textContent = JSON.stringify(data);
    if (!existing) document.head.appendChild(script);
    return () => {
      if (!existing) script.remove();
    };
  }, [id, data]);
}
