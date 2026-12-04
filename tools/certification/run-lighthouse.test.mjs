import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ORIGIN, ROUTES, LIGHTHOUSE_VERSION, assertTarget, assertPage, assertReport, statistics, serveBuild } from './run-lighthouse.mjs';

test('all 18 routes allow only the fixed loopback origin without target overrides', () => {
  assert.equal(ROUTES.length, 18);
  assert.equal(new Set(ROUTES).size, 18);
  for (const route of ROUTES) assert.equal(assertTarget(ORIGIN + route).pathname, route);
  for (const url of ['https://naturehaven-living.vercel.app/', 'http://localhost:4179/',
    'http://127.0.0.1:4180/', ORIGIN + '/login', ORIGIN + '/?target=https://evil.example',
    ORIGIN + '/#login', 'http://user:password@127.0.0.1:4179/']) {
    assert.throws(() => assertTarget(url));
  }
});
test('preflight rejects SSO redirects, access errors, non-HTML and missing/empty H1', () => {
  const page = { url: ORIGIN + '/', status: 200, contentType: 'text/html', html: '<title>Nature Haven</title><h1>เนเจอร์ เฮเว่น</h1>' };
  assert.equal(assertPage(page).h1, 'เนเจอร์ เฮเว่น');
  for (const change of [{ status: 302 }, { status: 401 }, { contentType: 'application/json' },
    { html: '<h1> </h1>' }, { html: '<title>Vercel Authentication</title><h1>Sign in</h1>' },
    { html: '<h1>Nature</h1><script src="/sso-api/login.js"></script>' }]) {
    assert.throws(() => assertPage({ ...page, ...change }));
  }
});
test('report validation rejects redirected login/other route, runtime error and invalid scores', () => {
  const report = { requestedUrl: ORIGIN + '/', finalDisplayedUrl: ORIGIN + '/', lighthouseVersion: LIGHTHOUSE_VERSION,
    audits: { 'http-status-code': { score: 1 } }, categories: Object.fromEntries(['performance', 'accessibility', 'best-practices', 'seo'].map(id => [id, { score: 0.9 }])) };
  assert.doesNotThrow(() => assertReport(report, ORIGIN + '/'));
  for (const change of [{ finalDisplayedUrl: ORIGIN + '/privacy' }, { finalDisplayedUrl: 'https://vercel.com/login' },
    { runtimeError: { code: 'NO_FCP' } }, { lighthouseVersion: '0.0.0' }, { audits: {} },
    { categories: {} }, { categories: { ...report.categories, performance: { score: NaN } } }]) {
    assert.throws(() => assertReport({ ...report, ...change }, ORIGIN + '/'));
  }
});
test('median/min/max retain per-metric scale and count missing results without fake zeros', () => {
  assert.deepEqual(statistics([0.2, 0.9, 0.7]), { count: 3, median: 0.7, min: 0.2, max: 0.9 });
  assert.deepEqual(statistics([null, undefined, NaN]), { count: 0, median: null, min: null, max: null });
  assert.equal(statistics([100, 200, 500]).median, 200);
});
test('static artifact server requires all SSG routes, serves exact files and denies writes/traversal', { skip: process.platform !== 'linux' ? 'Linux CI integration; local Windows loopback is denied by environment policy' : false }, async () => {
  const temporaryBase = await realpath(tmpdir());
  const directory = await mkdtemp(path.join(temporaryBase, 'nh-certification-'));
  const resolved = path.resolve(directory);
  assert.ok(resolved.startsWith(path.join(temporaryBase, 'nh-certification-')));
  let server;
  try {
    await assert.rejects(serveBuild(directory));
    for (const route of ROUTES) {
      const location = path.join(directory, route.slice(1));
      await mkdir(location, { recursive: true });
      await writeFile(path.join(location, 'index.html'), `<h1>${route}</h1>`);
    }
    server = await serveBuild(directory);
    const page = await fetch(ORIGIN + '/residence');
    assert.equal(page.status, 200);
    assert.equal(await page.text(), '<h1>/residence</h1>');
    assert.equal((await fetch(ORIGIN + '/absent')).status, 404);
    assert.equal((await fetch(ORIGIN + '/', { method: 'POST' })).status, 403);
    assert.equal((await fetch(ORIGIN + '/%2e%2e%2foutside')).status, 403);
  } finally {
    if (server) { server.closeAllConnections(); await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
    await rm(directory, { recursive: true, force: true });
  }
});
