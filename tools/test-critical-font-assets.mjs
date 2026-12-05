// Run after build: checks emitted font identity rather than source string shape.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const root = path.resolve('dist');
assert.ok(fs.existsSync(path.join(root, 'index.html')), 'Build output missing; run build first');
const css = fs.readdirSync(path.join(root, 'assets')).filter(file => file.endsWith('.css'))
  .map(file => fs.readFileSync(path.join(root, 'assets', file), 'utf8')).join('\n');
const faces = [...css.matchAll(/@font-face\s*\{[^}]+\}/g)].map(match => match[0]);
const expected = ['thai-300', 'latin-300', 'thai-500', 'latin-500'];
const hash = buffer => createHash('sha256').update(buffer).digest('hex');
function entries(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? entries(file) : entry.name === 'index.html' ? [file] : [];
  });
}
const pages = entries(root);
for (const page of pages) {
  const html = fs.readFileSync(page, 'utf8');
  const tags = [...html.matchAll(/<link\b[^>]*>/gi)].map(match => match[0])
    .filter(tag => /\brel="preload"/.test(tag) && /\bas="font"/.test(tag));
  assert.equal(tags.length, 4, `Expected exactly4critical font preloads: ${page}`);
  const seen = new Set();
  for (const tag of tags) {
    const href = tag.match(/\bhref="([^"]+)"/)?.[1];
    assert.ok(href?.startsWith('/assets/'), `Expected built asset URL: ${tag}`);
    assert.match(tag, /\btype="font\/woff2"/);
    assert.match(tag, /\bcrossorigin(?:\s|=|>)/);
    const subsetWeight = expected.find(value => path.basename(href).startsWith('ibm-plex-sans-thai-looped-' + value + '-normal-'));
    assert.ok(subsetWeight, `Unexpected font: ${href}`);
    assert.ok(!seen.has(subsetWeight), `Duplicate preload: ${href}`);
    seen.add(subsetWeight);
    const weight = subsetWeight.split('-')[1];
    assert.ok(faces.some(face => face.includes(href) && /font-family:["']?IBM Plex Sans Thai Looped/.test(face) && face.includes('font-weight:' + weight)), `Preload URL/face/weight not identical to emitted @font-face: ${href}`);
    const emitted = fs.readFileSync(path.join(root, href.slice(1)));
    const original = fs.readFileSync(path.join('node_modules/@fontsource/ibm-plex-sans-thai-looped/files', 'ibm-plex-sans-thai-looped-' + subsetWeight + '-normal.woff2'));
    assert.equal(hash(emitted), hash(original), `Font bytes changed: ${href}`);
  }
  assert.equal(seen.size, 4);
}
console.log(`[critical-fonts] PASS —4preloads exactly match emitted CSS face/weight/URL and original font bytes across ${pages.length} built HTML entries`);
