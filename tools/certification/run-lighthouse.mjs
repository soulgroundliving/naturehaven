// Read-only Lighthouse lab navigation of the locked CI build artifact.
// Preview authentication protection remains intact; no delivery-score claim.
// Official CLI: https://github.com/GoogleChrome/lighthouse/blob/main/readme.md
import fs from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'node:http';
import { promisify } from 'node:util';
import { brotliCompress, gzip, constants as zlibConstants } from 'node:zlib';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const PREVIEW_ORIGIN = 'https://naturehaven-ll6abh1pf-soulgroundlivings-projects.vercel.app';
export const ORIGIN = 'http://127.0.0.1:4179';
export const PREVIEW_SOURCE_SHA = 'bd5532c599250fceefffd99b0ea46d650cf8d5b6';
export const LIGHTHOUSE_VERSION = '13.7.0';
export const ROUTES = Object.freeze([
  '/', '/residence', '/journal', '/links', '/places', '/privacy',
  '/journal/build-diary-01', '/journal/build-diary-02-materials',
  '/journal/design-notes-01', '/journal/nest', '/journal/pets-at-home-25-sqm',
  '/journal/quiet-by-design', '/journal/saimai-in-numbers',
  '/collections/atmospheric-structure', '/collections/ergonomic-pet-friendly',
  '/collections/the-balcony', '/collections/the-bath', '/collections/the-sanctuary',
]);
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];
const METRICS = ['first-contentful-paint', 'largest-contentful-paint', 'speed-index',
  'total-blocking-time', 'cumulative-layout-shift'];
const RUNS = 3;

export function assertTarget(value) {
  const url = new URL(value);
  if (url.origin !== ORIGIN || url.username || url.password || url.search || url.hash || !ROUTES.includes(url.pathname)) {
    throw new Error(`Refusing non-allowlisted loopback target: ${value}`);
  }
  return url;
}
export function statistics(values) {
  const finite = values.filter((v) => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  const mid = Math.floor(finite.length / 2);
  return { count: finite.length, median: finite.length ? (finite.length % 2 ? finite[mid] : (finite[mid - 1] + finite[mid]) / 2) : null,
    min: finite[0] ?? null, max: finite.at(-1) ?? null };
}
export function assertPage({ url, status, html, contentType }) {
  assertTarget(url);
  if (status !== 200 || !contentType?.includes('text/html')) throw new Error(`Expected HTML200, got ${status}/${contentType}`);
  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1].replace(/<[^>]*>/g, '').trim();
  if (!h1 || /authentication required|log ?in|sign ?in|vercel authentication/i.test(title + ' ' + h1)
      || /\/sso-api\/|data-testid=["']login/i.test(html)) throw new Error('Missing real H1 or authentication/interstitial page');
  return { title, h1 };
}
export function assertReport(lhr, expectedUrl) {
  assertTarget(lhr.requestedUrl);
  const finalUrl = lhr.finalDisplayedUrl ?? lhr.finalUrl;
  assertTarget(finalUrl);
  if (new URL(finalUrl).pathname !== new URL(expectedUrl).pathname || lhr.requestedUrl !== expectedUrl) throw new Error('Lighthouse audited a different route');
  if (lhr.lighthouseVersion !== LIGHTHOUSE_VERSION) throw new Error('Unexpected Lighthouse version');
  if (lhr.runtimeError) throw new Error(`Lighthouse runtime error: ${lhr.runtimeError.code}`);
  if (lhr.audits?.['http-status-code']?.score !== 1) throw new Error('Lighthouse HTTP status audit did not pass');
  for (const category of CATEGORIES) if (!Number.isFinite(lhr.categories?.[category]?.score) || lhr.categories[category].score < 0 || lhr.categories[category].score > 1) throw new Error(`Missing ${category} score`);
}

export async function execute(command, args, timeout, graceMs = 10_000) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], env: process.env });
    let output = '', timedOut = false, forced = false, finished = false;
    let forceTimer, finalTimer;
    const cleanup = () => { clearTimeout(timer); clearTimeout(forceTimer); clearTimeout(finalTimer); };
    const finish = (error, result) => {
      if (finished) return;
      finished = true;
      cleanup();
      error ? reject(error) : resolve(result);
    };
    const timeoutError = (code, signal, cliExited) => Object.assign(new Error('CLI timed out after ' + timeout + 'ms; collection stopped for process isolation'), {
      output, timedOut: true, cleanup: { cliPid: child.pid, cliExited, code, signal, forced,
        chromeCleanup: 'Lighthouse/chrome-launcher receives SIGTERM; descendant exit not independently verified. No subsequent audit is allowed.' },
    });
    child.stdout.on('data', chunk => { output += chunk; });
    child.stderr.on('data', chunk => { output += chunk; });
    const timer = setTimeout(() => {
      timedOut = true;
      // Signal only this owned CLI. Its pinned chrome-launcher handles SIGTERM.
      child.kill('SIGTERM');
      forceTimer = setTimeout(() => {
        forced = true;
        child.kill('SIGKILL');
        finalTimer = setTimeout(() => finish(timeoutError(null, null, false)), 5_000);
      }, graceMs);
    }, timeout);
    child.once('error', error => finish(error));
    child.once('close', (code, signal) => timedOut ? finish(timeoutError(code, signal, true)) : finish(null, { code, output }));
  });
}

async function preflight(url) {
  assertTarget(url);
  // Do not follow a redirect to production, SSO or another host.
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30_000) });
  const reader = response.body?.getReader();
  let html = '', length = 0;
  const decoder = new TextDecoder();
  if (reader) {
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        length += value.byteLength;
        if (length > 2_000_000) throw new Error('Preflight HTML exceeds 2MB safety limit');
        html += decoder.decode(value, { stream: true });
      }
      html += decoder.decode();
    } finally { await reader.cancel(); }
  }
  return { url, status: response.status, ...assertPage({ url, status: response.status, html, contentType: response.headers.get('content-type') }),
    deliveryHeaders: { contentEncoding: response.headers.get('content-encoding'), contentLength: response.headers.get('content-length'),
      vary: response.headers.get('vary'), cacheControl: response.headers.get('cache-control') },
    xRobotsTag: response.headers.get('x-robots-tag'),
    robotsMeta: [...html.matchAll(/<meta\b[^>]*name=["']robots["'][^>]*>/gi)].map(match => match[0]),
    canonical: html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i)?.[0] ?? null };
}
function summarize(records, preflights) {
  return ROUTES.flatMap(route => ['mobile', 'desktop'].map(device => {
    const runs = records.filter(record => record.route === route && record.device === device);
    const valid = runs.filter(record => record.valid);
    return { route, device, validRuns: valid.length, expectedRuns: RUNS, complete: valid.length === RUNS,
      categories: Object.fromEntries(CATEGORIES.map(id => [id, statistics(valid.map(run => run.categories[id]))])),
      metrics: Object.fromEntries(METRICS.map(id => [id, statistics(valid.map(run => run.metrics[id]))])),
      // Retain each run's failing audit IDs; details stay in the raw JSON/HTML.
      diagnostics: valid.map(run => ({ run: run.run, failedAudits: run.failedAudits, warnings: run.warnings })),
      failures: runs.filter(run => !run.valid),
      seoContext: { intentionalNoindex: route === '/links', artifactXRobotsTag: preflights.find(page => page.url === ORIGIN + route)?.xRobotsTag ?? null,
        note: 'Raw SEO scores retained. /links intentional noindex is not adjusted. Local artifact does not model Vercel Preview X-Robots-Tag/noindex, CSP, CDN or access protection. Build SEO checks are separate.' } };
  }));
}


const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.glb': 'model/gltf-binary', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain' };

export const DELIVERY_MODEL = Object.freeze({ id: 'local-text-compression-v2',
  description: 'Loopback only: text negotiated br(quality5)/gzip(level6)/identity; HTTP no-store unchanged; not Vercel/CDN/cache delivery.',
  comparison: 'New delivery model: do not interpret differences from uncompressed-v1 as application-only improvements.' });
const compressBrotli = promisify(brotliCompress);
const compressGzip = promisify(gzip);
const TEXT_TYPES = /^(?:text\/|application\/(?:json|xml|javascript)|image\/svg\+xml)/i;

// RFC9110 section12.5.3: absent/empty field can safely receive identity;
// named codings override wildcard. Identity is an acceptable fallback unless
// excluded; an explicit identity preference competes with listed codings.
export function negotiateEncoding(header, compressible = true) {
  if (header === undefined || !header.trim()) return 'identity';
  const weights = new Map();
  for (const entry of header.split(',')) {
    const [rawToken, ...parameters] = entry.trim().toLowerCase().split(';');
    const token = rawToken.trim();
    if (!token) continue;
    let quality = 1;
    for (const parameter of parameters) {
      const match = parameter.trim().match(/^q\s*=\s*(.*)$/);
      if (match) quality = /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(match[1]) ? Number(match[1]) : 0;
    }
    weights.set(token, Math.max(weights.get(token) ?? 0, quality));
  }
  const quality = coding => weights.get(coding) ?? weights.get('*') ?? 0;
  const accepted = compressible ? ['br', 'gzip'].map(coding => ({ coding, q: quality(coding) })).filter(item => item.q > 0) : [];
  if (weights.has('identity')) accepted.push({ coding: 'identity', q: weights.get('identity') });
  accepted.sort((a, b) => b.q - a.q);
  if (accepted[0]?.q > 0) return accepted[0].coding;
  return (weights.get('identity') ?? (weights.get('*') === 0 ? 0 : 1)) > 0 ? 'identity' : null;
}
export async function representation(body, contentType, acceptEncoding) {
  const encoding = negotiateEncoding(acceptEncoding, TEXT_TYPES.test(contentType));
  if (encoding === null) return null;
  const encoded = encoding === 'br' ? await compressBrotli(body, { params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 5 } })
    : encoding === 'gzip' ? await compressGzip(body, { level: 6 }) : body;
  return { body: encoded, headers: { 'Content-Type': contentType, 'Content-Length': encoded.length,
    'Cache-Control': 'no-store', Vary: 'Accept-Encoding', ...(encoding === 'identity' ? {} : { 'Content-Encoding': encoding }) } };
}

export async function serveBuild(directory) {
  const root = await fs.realpath(directory);
  // Require all 18 actual SSG files; never fall back to the homepage shell.
  for (const route of ROUTES) await fs.access(path.join(root, route.slice(1), 'index.html'));
  const server = createServer(async (request, response) => {
    try {
      if (request.headers.host !== '127.0.0.1:4179' || !['GET', 'HEAD'].includes(request.method)) {
        response.writeHead(403).end(); return;
      }
      const url = new URL(request.url, ORIGIN);
      if (url.origin !== ORIGIN) { response.writeHead(403).end(); return; }
      const pathname = decodeURIComponent(url.pathname);
      const relative = ROUTES.includes(pathname) ? path.join(pathname.slice(1), 'index.html') : pathname.slice(1);
      const candidate = path.resolve(root, relative);
      if (!candidate.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
      const file = await fs.realpath(candidate);
      if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
      const stat = await fs.stat(file);
      if (!stat.isFile()) { response.writeHead(404).end(); return; }
      const body = await fs.readFile(file);
      const selected = await representation(body, MIME[path.extname(file)] ?? 'application/octet-stream', request.headers['accept-encoding']);
      if (!selected) {
        response.writeHead(406, { Vary: 'Accept-Encoding', 'Content-Length': 0, 'Cache-Control': 'no-store' }).end(); return;
      }
      response.writeHead(200, selected.headers);
      response.end(request.method === 'HEAD' ? undefined : selected.body);
    } catch { response.writeHead(404).end(); }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(4179, '127.0.0.1', resolve);
  });
  return server;
}

export async function main() {
  const plan = { deliveryModel: DELIVERY_MODEL, scope: 'CI-built artifact lab; not Preview delivery, production, field data or physical iPhone/Safari', origin: ORIGIN, previewOrigin: PREVIEW_ORIGIN, previewSourceSha: PREVIEW_SOURCE_SHA, routes: ROUTES, devices: ['mobile', 'desktop'], runs: RUNS, total: ROUTES.length * 2 * RUNS };
  if (process.argv.includes('--check-plan')) { console.log(JSON.stringify(plan, null, 2)); return; }
  if (process.argv.length > 2) throw new Error('No target overrides accepted; only --check-plan is supported');
  if (process.platform !== 'linux') throw new Error('Certification requires the authorized Linux CI runner');
  const outputDir = path.resolve('artifacts/certification/lighthouse-compressed-v2');
  await fs.mkdir(path.dirname(outputDir), { recursive: true });
  // Fail rather than overwrite any previous evidence, including a partial run.
  await fs.mkdir(outputDir);
  const chrome = process.env.CHROME_PATH;
  const cli = process.env.LIGHTHOUSE_CLI;
  if (!chrome || !cli) throw new Error('CHROME_PATH and LIGHTHOUSE_CLI are required');
  await fs.access(chrome);
  await fs.access(cli);
  const version = await execute(process.execPath, [cli, '--version'], 15_000);
  if (version.code !== 0 || version.output.trim() !== LIGHTHOUSE_VERSION) throw new Error('Pinned Lighthouse version check failed');
  const chromeVersion = await execute(chrome, ['--version'], 15_000);
  if (chromeVersion.code !== 0) throw new Error('Preinstalled Chrome version check failed');
  const metadata = { ...plan, startedAt: new Date().toISOString(), node: process.version, chrome: chromeVersion.output.trim(),
    runnerOs: process.env.RUNNER_OS, runnerImage: process.env.ImageVersion, workflowSha: process.env.GITHUB_SHA,
    freshStorage: 'Lighthouse CLI default storage reset; separate CLI/browser per run; no consent seeding',
    timeoutIsolation: '120s CLI budget; wait10s for SIGTERM cleanup, then kill only owned CLI if necessary. Stop entire collection after timeout; no skipped audits or blanket Chrome process kills.',
    scoring: 'Per-category scores are fractions 0..1. No category averaging or fabricated overall /10 rating. Lab emulation is not physical iPhone/Safari or field CWV.' };
  await fs.writeFile(path.join(outputDir, 'metadata.json'), JSON.stringify(metadata, null, 2));
  const server = await serveBuild(path.resolve('dist'));
  try {
  const records = [], preflights = [];
  const save = async () => {
    const summary = summarize(records, preflights);
    await fs.writeFile(path.join(outputDir, 'summary.json'), JSON.stringify({ metadata, preflights, records, pages: summary }, null, 2));
    const lines = ['# Lighthouse CI artifact lab results', '', DELIVERY_MODEL.description, '', DELIVERY_MODEL.comparison, '', metadata.scoring, '', `Preview provenance only: ${PREVIEW_ORIGIN} at ${PREVIEW_SOURCE_SHA}. Scores measure the CI-built artifact over loopback, not this protected Preview.`, '',
      '| Route | Device | Valid runs | Performance median/worst | Accessibility median/worst | Best practices median/worst | SEO median/worst |',
      '|---|---|---:|---:|---:|---:|---:|'];
    const score = value => value === null ? '—' : (value * 100).toFixed(1);
    for (const page of summary) lines.push(`| ${page.route} | ${page.device} | ${page.validRuns}/3 | ${CATEGORIES.map(id => `${score(page.categories[id].median)}/${score(page.categories[id].min)}`).join(' | ')} |`);
    lines.push('', 'SEO remains raw: /links intentionally has noindex. Local delivery does not reproduce protected Vercel Preview headers, CSP/cache/CDN behavior. Build SEO validation is separate.', '',
      'Fresh visitor storage defaults; no consent clicks or transaction actions. Timing metrics use native Lighthouse units (ms; CLS unitless). Diagnostics and raw reports are retained. Incomplete groups cannot certify a page.');
    await fs.writeFile(path.join(outputDir, 'summary.md'), lines.join('\n') + '\n');
  };
  // Fail closed before benchmarking if any route is inaccessible or a login page.
  for (const route of ROUTES) {
    try { preflights.push(await preflight(ORIGIN + route)); }
    catch (error) { records.push({ route, stage: 'preflight', valid: false, error: error.message }); await save(); throw error; }
    await save();
  }
  const deadline = Date.now() + 72 * 60_000;
  for (let run = 1; run <= RUNS; run++) for (const route of ROUTES) for (const device of ['mobile', 'desktop']) {
    const stem = `${route === '/' ? 'home' : route.slice(1).replaceAll('/', '__')}--${device}--${run}`;
    const base = path.join(outputDir, stem);
    const url = ORIGIN + route;
    if (Date.now() + 15_000 >= deadline) { await save(); throw new Error('72-minute audit budget reached; incomplete groups remain unverified'); }
    try {
      assertTarget(url);
      const args = [cli, url, '--output=json', '--output=html', `--output-path=${base}`,
        '--chrome-flags=--headless', '--max-wait-for-load=45000'];
      if (device === 'desktop') args.push('--preset=desktop');
      const result = await execute(process.execPath, args, Math.min(120_000, deadline - Date.now()));
      await fs.writeFile(`${base}.log`, result.output);
      if (result.code !== 0) throw new Error(`Lighthouse exited ${result.code}; see ${stem}.log`);
      const lhr = JSON.parse(await fs.readFile(`${base}.report.json`, 'utf8'));
      assertReport(lhr, url);
      records.push({ route, device, run, valid: true, report: `${stem}.report.json`, fetchTime: lhr.fetchTime,
        settings: lhr.configSettings, environment: lhr.environment,
        categories: Object.fromEntries(CATEGORIES.map(id => [id, lhr.categories[id].score])),
        metrics: Object.fromEntries(METRICS.map(id => [id, lhr.audits[id]?.numericValue ?? null])),
        failedAudits: Object.values(lhr.audits).filter(audit => audit.score !== null && audit.score < 1)
          .map(audit => ({ id: audit.id, title: audit.title, score: audit.score, displayValue: audit.displayValue, explanation: audit.explanation,
            savingsMs: audit.details?.overallSavingsMs, savingsBytes: audit.details?.overallSavingsBytes })), warnings: lhr.runWarnings ?? [] });
    } catch (error) {
      if (error.output) await fs.writeFile(`${base}.log`, error.output);
      records.push({ route, device, run, valid: false, error: error.message, timedOut: error.timedOut ?? false, cleanup: error.cleanup });
      if (error.timedOut) {
        metadata.stoppedAt = new Date().toISOString();
        metadata.stopReason = 'Timeout: browser descendant cleanup cannot be independently certified; later runs not collected.';
        await save();
        throw error;
      }
    }
    await save();
    console.log(`[certification] ${route} ${device} ${run}/3: ${records.at(-1).valid ? 'collected' : 'FAILED'}`);
  }
  metadata.finishedAt = new Date().toISOString();
  await save();
  if (records.length !== plan.total || records.some(record => !record.valid)) throw new Error('Incomplete/invalid Lighthouse collection; inspect summary and raw artifacts');
  } finally {
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(`[certification] ${error.stack ?? error}`); process.exitCode = 1; });
}
