import assert from 'node:assert/strict';
import test from 'node:test';
import { homeStaticPreloads, pruneHomePrerenderPreloads } from '../home-prerender-preloads.mjs';

const manifest = {
  'src/App.tsx': { file: 'assets/App-a1.js', imports: ['_shared.js'], dynamicImports: ['src/BelowFold.tsx'] },
  '_shared.js': { file: 'assets/shared-b2.js', imports: ['_leaf.js'] },
  '_leaf.js': { file: 'assets/leaf-c3.js', imports: ['_shared.js'] },
  'src/BelowFold.tsx': { file: 'assets/BelowFold-d4.js', imports: ['_lazy-shared.js'] },
  '_lazy-shared.js': { file: 'assets/lazy-e5.js' },
};
const templateModule = '<link rel="modulepreload" crossorigin href="/assets/entry-f6.js">';
const template = `<html><head>${templateModule}</head><body></body></html>`;
const heroBody = '<body><div id="root"><h1>Nature Haven</h1><img src="/hero.webp" fetchpriority="high"></div></body></html>';
const belowFold = '<link rel="modulepreload" href="/assets/BelowFold-d4.js">';
const invisible = `<!-- ${belowFold} --><script>const hint = '${belowFold}';</script>`;

test('follows only recursive static imports, handles sharing/cycles', () => {
  assert.deepEqual(homeStaticPreloads(manifest), ['/assets/App-a1.js', '/assets/shared-b2.js', '/assets/leaf-c3.js']);
});

test('resolves Rollup generated Home key only from index direct dynamic entries', () => {
  const generated = {
    'index.html': { file: 'assets/index-z0.js', isEntry:true, dynamicImports: ['_App-a1.js', 'src/BelowFold.tsx'] },
    '_App-a1.js': { ...manifest['src/App.tsx'], isDynamicEntry:true, name:'App', imports:['index.html', '_shared.js'] },
    '_shared.js': manifest['_shared.js'], '_leaf.js': manifest['_leaf.js'],
    'src/BelowFold.tsx': manifest['src/BelowFold.tsx'],
    '_NotDirect.js': { file:'assets/NotDirect.js', isDynamicEntry:true, name:'App' },
  };
  assert.deepEqual(homeStaticPreloads(generated), ['/assets/App-a1.js', '/assets/index-z0.js', '/assets/shared-b2.js', '/assets/leaf-c3.js']);
  generated['index.html'].dynamicImports.push('_NotDirect.js');
  assert.throws(() => homeStaticPreloads(generated), /ambiguous/);
  generated['index.html'].dynamicImports = ['src/BelowFold.tsx'];
  assert.throws(() => homeStaticPreloads(generated), /ambiguous/);
});

test('Home removes captured lazy preloads but preserves exact non-module nodes and Hero', () => {
  const font = '<link rel="preload" as="font" href="/font.woff2" crossorigin>';
  const stylesheet = '<link rel="stylesheet" href="/assets/BelowFold.css">';
  const hero = '<link rel="preload" as="image" href="/hero.webp">';
  const existingHome = '<link crossorigin href="/assets/App-a1.js" rel="modulepreload">';
  const lazy = '<link href="/assets/lazy-e5.js" rel="modulepreload">';
  const html = `<html><head>${font}${stylesheet}${hero}${existingHome}${templateModule}${belowFold}${lazy}</head>${heroBody}`;
  const result = pruneHomePrerenderPreloads('/', html, template, manifest);
  assert.ok(result.includes(`${font}${stylesheet}${hero}${existingHome}${templateModule}`));
  assert.ok(result.endsWith(heroBody));
  assert.ok(!result.includes(belowFold));
  assert.ok(!result.includes(lazy));
  for (const href of homeStaticPreloads(manifest)) assert.equal(result.split(`href="${href}"`).length, 2);
  assert.equal(pruneHomePrerenderPreloads('/', result, template, manifest), result);
});

test('missing template, Home and static graph preloads are added once', () => {
  const html = `<html><head>${belowFold}${belowFold}${invisible}</head>${heroBody}`;
  const result = pruneHomePrerenderPreloads('/', html, template, manifest);
  assert.ok(result.includes(templateModule));
  assert.ok(result.includes(invisible));
  assert.equal(result.split(belowFold).length, 3); // comment/script untouched
  for (const href of homeStaticPreloads(manifest)) {
    assert.equal(result.split(`<link rel="modulepreload" crossorigin href="${href}">`).length, 2);
  }
});

test('non-Home route output remains byte-identical, independent of graph', () => {
  const html = `<html><head>${belowFold}</head>${heroBody}`;
  assert.equal(pruneHomePrerenderPreloads('/places', html, '', null), html);
  assert.equal(pruneHomePrerenderPreloads('/journal/example', html, '', null), html);
});

test('fails closed if static graph is absent, corrupt or unsafe', () => {
  const html = `<html><head>${belowFold}</head>${heroBody}`;
  for (const bad of [null, {}, { 'src/App.tsx': { file: 'assets/missing.js', imports: ['missing'] } },
    { 'src/App.tsx': { file: '../unsafe.js' } }, { 'src/App.tsx': { file: 'assets/x.js', imports: 'wrong' } }]) {
    assert.throws(() => pruneHomePrerenderPreloads('/', html, template, bad), /manifest chunk/);
  }
  assert.throws(() => pruneHomePrerenderPreloads('/', '<html></html>', template, manifest), /HTML head/);
});
