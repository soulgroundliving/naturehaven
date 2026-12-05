import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { request } from 'node:http';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { ORIGIN, ROUTES, LIGHTHOUSE_VERSION, assertTarget, assertPage, assertReport, statistics, serveBuild, negotiateEncoding, representation, execute } from './run-lighthouse.mjs';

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

test('encoding negotiation honors qvalues, wildcard exclusions and identity fallback', () => {
  for (const [header, expected] of [[undefined, 'identity'], ['', 'identity'], ['br, gzip', 'br'], ['gzip', 'gzip'], ['gzip ;q=1, identity;q=0', 'gzip'],
    ['br;q=0.2, gzip;q=0.8', 'gzip'], ['br;q=0,gzip;q=0', 'identity'], ['br;q=0,*;q=1', 'gzip'],
    ['gzip;q=0,*;q=0', null], ['identity;q=0,*;q=0', null], ['identity;q=1,br;q=0.5', 'identity'],
    ['identity;q=0,br;q=1', 'br'], ['br;q=garbage,gzip;q=0.5', 'gzip'], ['BR;Q=0,GZIP;Q=0', 'identity']]) {
    assert.equal(negotiateEncoding(header), expected, String(header));
  }
  assert.equal(negotiateEncoding('br, gzip', false), 'identity');
  assert.equal(negotiateEncoding('br, identity;q=0', false), null);
});
test('encoded representations preserve exact text, length, type and identity semantics', async () => {
  const body = Buffer.from('<h1>สายไหม Nature Haven</h1>'.repeat(100));
  for (const encoding of ['br', 'gzip']) {
    const result = await representation(body, 'text/html; charset=utf-8', encoding);
    assert.equal(result.headers['Content-Encoding'], encoding);
    assert.equal(result.headers['Content-Length'], result.body.length);
    assert.equal(result.headers.Vary, 'Accept-Encoding');
    assert.equal(result.headers['Cache-Control'], 'no-store');
    assert.deepEqual(encoding === 'br' ? brotliDecompressSync(result.body) : gunzipSync(result.body), body);
  }
  const identity = await representation(body, 'text/html', 'br;q=0,gzip;q=0');
  assert.equal(identity.headers['Content-Encoding'], undefined);
  assert.deepEqual(identity.body, body);
  assert.equal(await representation(body, 'text/html', '*;q=0'), null);
  const binary = await representation(body, 'image/webp', 'br,gzip');
  assert.equal(binary.headers['Content-Encoding'], undefined);
  assert.deepEqual(binary.body, body);
});
function rawRequest(method, acceptEncoding) {
  return new Promise((resolve, reject) => {
    const headers = acceptEncoding === undefined ? {} : { 'Accept-Encoding': acceptEncoding };
    const req = request(ORIGIN + '/residence', { method, headers }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('error', reject);
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
    req.end();
  });
}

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
    for (const encoding of ['br', 'gzip']) {
      const get = await rawRequest('GET', encoding);
      assert.equal(get.status, 200);
      assert.equal(get.headers['content-encoding'], encoding);
      assert.equal(get.headers.vary, 'Accept-Encoding');
      assert.equal(Number(get.headers['content-length']), get.body.length);
      assert.equal((encoding === 'br' ? brotliDecompressSync(get.body) : gunzipSync(get.body)).toString(), '<h1>/residence</h1>');
      const head = await rawRequest('HEAD', encoding);
      assert.equal(head.status, 200);
      assert.equal(head.body.length, 0);
      assert.equal(head.headers['content-encoding'], encoding);
      assert.equal(head.headers['content-length'], get.headers['content-length']);
    }
    const identity = await rawRequest('GET', 'br;q=0,gzip;q=0');
    assert.equal(identity.headers['content-encoding'], undefined);
    assert.equal(identity.body.toString(), '<h1>/residence</h1>');
    assert.equal((await rawRequest('GET', '*;q=0')).status, 406);
    assert.equal((await fetch(ORIGIN + '/absent')).status, 404);
    assert.equal((await fetch(ORIGIN + '/', { method: 'POST' })).status, 403);
    assert.equal((await fetch(ORIGIN + '/%2e%2e%2foutside')).status, 403);
  } finally {
    if (server) { server.closeAllConnections(); await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
    await rm(directory, { recursive: true, force: true });
  }
});

// A fixture child is the process owned by this test; no browser is launched.
test('CLI timeout waits for bounded owned-process exit and exposes stop/isolation evidence', async () => {
  await assert.rejects(execute(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], 100, 100), error => {
    assert.equal(error.timedOut, true);
    assert.equal(error.cleanup.cliExited, true);
    assert.ok(error.cleanup.cliPid > 0);
    assert.match(error.cleanup.chromeCleanup, /No subsequent audit/);
    return true;
  });
});
