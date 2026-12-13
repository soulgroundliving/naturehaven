// Prerender captures Vite's runtime-injected modulepreloads, including every
// lazy Home section visited during the snapshot. Do not turn those runtime
// imports into parser-time requests on the next visitor's first navigation.
const HEAD = /(<head\b[^>]*>)([\s\S]*?)(<\/head\s*>)/i;
const HEAD_TOKEN = /<!--[\s\S]*?-->|<(?:script|style|title)\b[^>]*>[\s\S]*?<\/(?:script|style|title)\s*>|<link\b(?:"[^"]*"|'[^']*'|[^'">])*\s*\/?>/gi;

function attribute(tag, name) {
  const value = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return value?.[1] ?? value?.[2] ?? value?.[3];
}

function moduleHref(tag) {
  if (!/^<link\b/i.test(tag)) return undefined;
  if (!attribute(tag, 'rel')?.toLowerCase().split(/\s+/).includes('modulepreload')) return undefined;
  const href = attribute(tag, 'href');
  if (!href) throw new Error('Home prerender modulepreload has no href');
  return href.startsWith('./') ? href.slice(1) : href;
}

export function homeStaticPreloads(manifest) {
  const seen = new Set();
  const hrefs = new Set();
  const visit = key => {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest?.[key];
    // Vite emits local, relative JS chunk files. Never silently guess a graph
    // when manifest generation or a source rename breaks that contract.
    if (!chunk || typeof chunk.file !== 'string' ||
        !/^[\w.~/-]+\.m?js$/.test(chunk.file) || chunk.file.startsWith('/') ||
        chunk.file.split('/').some(part => part === '..' || part === '.') ||
        (chunk.imports !== undefined && !Array.isArray(chunk.imports))) {
      throw new Error(`Missing or invalid static Home manifest chunk: ${key}`);
    }
    hrefs.add(`/${chunk.file}`);
    // Crucially: do not follow dynamicImports (the below-fold lazy sections).
    for (const dependency of chunk.imports ?? []) visit(dependency);
  };
  // Rollup can emit a generated key for a dynamic entry that also imports
  // the entry chunk (as Home currently does). Resolve it from the actual
  // index entry's direct imports, not by guessing the hashed filename.
  let homeKey = 'src/App.tsx';
  if (!manifest?.[homeKey]) {
    const entry = manifest?.['index.html'];
    const directImports = entry?.isEntry && Array.isArray(entry.dynamicImports) ? entry.dynamicImports : [];
    const candidates = directImports.filter(key => manifest[key]?.isDynamicEntry && manifest[key]?.name === 'App');
    if (candidates.length !== 1) throw new Error('Missing or ambiguous static Home manifest chunk');
    [homeKey] = candidates;
  }
  visit(homeKey);
  return [...hrefs];
}

export function pruneHomePrerenderPreloads(route, html, template, manifest) {
  if (route !== '/') return html;
  const templateHead = template.match(HEAD);
  if (!templateHead || !HEAD.test(html)) throw new Error('Missing Home prerender HTML head');

  // Keep all build-template modulepreloads (initial entry's static imports),
  // including their original attributes, and the specific Home static graph.
  const allowed = new Map();
  for (const href of homeStaticPreloads(manifest)) {
    allowed.set(href, `<link rel="modulepreload" crossorigin href="${href}">`);
  }
  for (const [tag] of templateHead[2].matchAll(HEAD_TOKEN)) {
    const href = moduleHref(tag);
    if (href) allowed.set(href, tag);
  }

  return html.replace(HEAD, (_, open, head, close) => {
    const retained = new Set();
    const pruned = head.replace(HEAD_TOKEN, tag => {
      const href = moduleHref(tag);
      if (!href) return tag;
      if (!allowed.has(href) || retained.has(href)) return '';
      retained.add(href);
      return tag;
    });
    // Ensure Home and its static dependencies are warm even if the snapshot
    // had no preload tag for them. Every other node and asset hint is untouched.
    const missing = [...allowed].filter(([href]) => !retained.has(href)).map(([, tag]) => tag);
    return open + pruned + missing.join('') + close;
  });
}
