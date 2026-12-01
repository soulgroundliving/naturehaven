import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('.');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const assert = (condition, message) => {
  if (!condition) throw new Error(`[seo] ${message}`);
};

const sitemap = read('public/sitemap.xml');
assert(sitemap.includes('<loc>https://naturehaven-living.vercel.app/places</loc>'), 'sitemap must include /places');
assert(!sitemap.includes('2026-09-01'), 'sitemap must not retain the stale September availability date');

// public/sitemap.xml is a hand-kept mirror of tools/prerender.mjs ROUTES, and nothing else
// fails when a route is added without touching it — /journal/nest and /journal/design-notes-01
// both went live missing. Enforce the mirror for the routes derived from content files.
for (const [dir, prefix] of [['src/content/journal', '/journal'], ['src/content/collections', '/collections']]) {
  const slugs = fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith('.ts') && !f.startsWith('_')).map((f) => f.replace(/\.ts$/, ''));
  assert(slugs.length > 0, `no content files found in ${dir} — the sitemap mirror check would pass vacuously`);
  for (const slug of slugs) {
    assert(sitemap.includes(`<loc>https://naturehaven-living.vercel.app${prefix}/${slug}</loc>`), `sitemap is missing ${prefix}/${slug} — add it to public/sitemap.xml`);
  }
}

const index = read('index.html');
assert(index.includes('"@type": "WebSite"'), 'index must retain the site-wide WebSite schema');
assert(index.includes('<title>อพาร์ทเม้นท์สายไหม เลี้ยงสัตว์ได้ | Nature Haven</title>'), 'index title must target Saimai apartment + pet-friendly intent');
assert(index.includes('Nature Haven อพาร์ทเม้นท์สายไหม เลี้ยงสัตว์ได้ทั้งตึก'), 'index description must describe the Saimai pet-friendly residence');
assert(!index.includes('"@type": "FAQPage"'), 'FAQPage must not be global in the static shell');
assert(!index.includes('"@type": "LocalBusiness"'), 'LocalBusiness must not be global in the static shell');
assert(!index.includes('"@type": "ApartmentComplex"'), 'ApartmentComplex must not be global in the static shell');
assert(index.includes('"availabilityStarts": "2026-12-01"') === false, 'availability must be route-managed, not duplicated in static shell');

const dist = path.join(root, 'dist');
const routeFile = (route) => route === '/' ? path.join(dist, 'index.html') : path.join(dist, route.slice(1), 'index.html');
const schemaTypes = (html) => [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].flatMap((match) => {
  try {
    const parsed = JSON.parse(match[1]);
    return (Array.isArray(parsed) ? parsed : [parsed]).map((item) => item['@type']);
  } catch {
    return [];
  }
});

for (const route of ['/', '/residence', '/places', '/journal', '/links', '/privacy']) {
  const file = routeFile(route);
  assert(fs.existsSync(file), `prerendered route is missing: ${route}`);
  const html = fs.readFileSync(file, 'utf8');
  assert(html.includes('<link rel="canonical"'), `canonical is missing: ${route}`);
  const types = schemaTypes(html);
  if (route === '/') {
    for (const type of ['WebSite', 'Organization', 'ApartmentComplex', 'FAQPage']) {
      assert(types.includes(type), `homepage must include ${type}`);
    }
    assert(html.includes('Coming Soon 2027'), 'homepage must use the confirmed year-level opening status');
    assert(!html.includes('2026-12-01') && !html.includes('2027-03-01'), 'homepage must not publish placeholder booking or move-in dates');
    assert(html.includes('500 บาท/ตัว/เดือน'), 'homepage FAQ schema must include the confirmed 500 THB pet fee');
    assert(html.includes('อพาร์ทเม้นท์สายไหม'), 'homepage must retain the Saimai apartment search phrase');
    assert(html.includes('อพาร์ทเมนท์เลี้ยงสัตว์ได้'), 'homepage must retain the pet-friendly apartment search phrase');
    assert(!types.includes('LocalBusiness'), 'homepage must not claim LocalBusiness without an eligible office');
  } else if (route === '/residence') {
    assert(types.includes('ApartmentComplex'), '/residence must include ApartmentComplex');
    assert(!types.includes('FAQPage') && !types.includes('Organization'), '/residence must not include homepage-only schemas');
  } else if (route === '/places') {
    assert(types.includes('CollectionPage'), '/places must include CollectionPage');
    assert(!types.includes('FAQPage') && !types.includes('ApartmentComplex') && !types.includes('LocalBusiness'), '/places must not include homepage-only schemas');
  } else if (route === '/journal') {
    assert(types.includes('CollectionPage'), '/journal must include CollectionPage');
    assert(!types.includes('FAQPage'), '/journal must not include FAQPage');
  } else {
    assert(types.includes('WebPage'), `${route} must include WebPage`);
    assert(!types.includes('FAQPage'), `${route} must not include FAQPage`);
  }
}

console.log('[seo] PASS — sitemap, static shell, prerendered route schemas, canonical tags, and availability date are consistent');
