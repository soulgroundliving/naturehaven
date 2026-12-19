import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import { preview } from 'vite';

// Run after npm run build. Keep one tab in front to exercise delayed paints
// in the others. Measure from the React mount, excluding prerendered markup.
const server = await preview({ preview: { host: '127.0.0.1', port: 4297, strictPort: true, open: false } });
let browser;
try {
  browser = await puppeteer.launch({ headless: true });
  const pages = [];
  for (const width of [375, 390, 1440, 393]) {
    const page = await browser.newPage();
    await page.setViewport({ width, height: 844, isMobile: width < 500, hasTouch: width < 500 });
    pages.push({ page, width });
  }
  await Promise.all(pages.map(async ({ page, width }) => {
    await page.goto('http://127.0.0.1:4297/#contact', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('#contact') && !document.querySelector('#nh-prelock') && document.body.innerText.includes('Nature Haven คืออะไร?'), { polling: 100, timeout: 10000 });
    await new Promise(resolve => setTimeout(resolve, 1200));
    const result = await page.evaluate(() => ({
      top: document.querySelector('#contact').getBoundingClientRect().top,
      line: document.querySelector('#contact a[href*="line.me"]').getBoundingClientRect().top,
      state: document.visibilityState,
      time: Math.round(performance.now()),
    }));
    console.log(width, result);
    assert.ok(Math.abs(result.top - 80) < 30 && result.line > 0 && result.line < 844);
    assert.ok(result.time < 4000, 'must land before final fallback');
  }));
  const active = pages.at(-1).page;
  await active.keyboard.press('Home');
  await new Promise(resolve => setTimeout(resolve, 4200));
  assert.equal(await active.evaluate(() => window.scrollY), 0, 'respect visitor input after landing');
} finally {
  await browser?.close();
  await server.close();
}
