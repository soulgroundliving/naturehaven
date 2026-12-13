// Run only after a production deployment has published the key file and the changed URLs.
import fs from 'node:fs/promises';

const site = 'https://naturehaven-living.vercel.app';
const keyFiles = (await fs.readdir(new URL('../public/', import.meta.url)))
  .filter((name) => /^[a-f0-9]{32}\.txt$/.test(name));
if (keyFiles.length !== 1) throw new Error('Expected one public IndexNow key file');
const key = keyFiles[0].slice(0, -4);
const keyLocation = `${site}/${key}.txt`;
const paths = process.argv.slice(2);
if (!paths.length) throw new Error('Specify changed production paths, for example: npm run seo:indexnow -- / /residence');
const keyResponse = await fetch(keyLocation);
if (!keyResponse.ok || (await keyResponse.text()).trim() !== key) {
  throw new Error('Production key is not yet available; deploy and verify first.');
}
const sitemapResponse = await fetch(`${site}/sitemap.xml`);
if (!sitemapResponse.ok) throw new Error('Production sitemap is not available');
const sitemap = await sitemapResponse.text();
const urls = [...new Set(paths.map((p) => new URL(p, site).href))];
for (const url of urls) {
  if (new URL(url).origin !== site || !sitemap.includes(`<loc>${url}</loc>`)) {
    throw new Error(`URL is not an indexable production sitemap entry: ${url}`);
  }
}
const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(site).host, key, keyLocation, urlList: urls }),
});
if (![200, 202].includes(response.status)) throw new Error(`IndexNow returned ${response.status}`);
console.log(`IndexNow accepted ${urls.length} URL(s), status ${response.status}; indexing is not guaranteed.`);
