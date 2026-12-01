// Checks on a built site as a tree of files: that every local link, script,
// stylesheet and image an HTML page names is a file in the tree, and that the
// generated blocks stand where the page's "uhp:" marker comments stood.
//
// Everything here is a pure function of a "tree" (which files exist, and the
// text of the HTML ones), so the specs run it on small trees held in memory.
// scripts/check-site.mjs runs it on dist/, and scripts/release-check.mjs on the
// site ZIP unpacked into a nested folder.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// ------------------------------------------------------------------ trees

/** A tree read from a folder on disk. Paths are relative, with forward slashes. */
export function dirTree(root) {
  const files = [];
  (function walk(dir, prefix) {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path, `${prefix}${name}/`);
      else files.push(`${prefix}${name}`);
    }
  })(root, '');
  const set = new Set(files);
  return {
    files,
    has: (path) => set.has(path),
    isDir: (path) => existsSync(join(root, path)) && statSync(join(root, path)).isDirectory(),
    read: (path) => readFileSync(join(root, path), 'utf8'),
  };
}

/** A tree held in memory: `{ 'index.html': '<html>…', 'assets/a.js': '' }`. */
export function memoryTree(contents) {
  const files = Object.keys(contents).sort();
  return {
    files,
    has: (path) => Object.hasOwn(contents, path),
    isDir: (path) => files.some((file) => file.startsWith(`${path.replace(/\/$/, '')}/`)),
    read: (path) => contents[path],
  };
}

// ------------------------------------------------------------- references

const ENTITIES = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', '#39': "'", '#x27': "'" };
const decode = (text) => text.replace(/&(amp|quot|apos|lt|gt|#39|#x27);/gi, (_, name) => ENTITIES[name.toLowerCase()]);

const TAG = /<([a-zA-Z][\w:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>]+))?)*)\s*\/?>/g;
const ATTR = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g;
/** Attributes that name another file or a place in a page. */
const REF_ATTRS = new Set(['href', 'src', 'poster', 'xlink:href']);

function attributes(text) {
  const found = {};
  for (const [, name, double, single, bare] of text.matchAll(ATTR)) {
    found[name.toLowerCase()] = decode(double ?? single ?? bare ?? '');
  }
  return found;
}

/**
 * What a page refers to and what it can be referred to by.
 *
 * `refs` are the values of href, src, srcset, poster and <object data>, plus the
 * relative imports of an inline module script. `ids` are the id attributes
 * (and <a name>), the targets of "#fragment" links. Comments and the text of
 * scripts and styles are not read as markup.
 */
export function scanPage(html) {
  const refs = [];
  const moduleCode = [];
  const markup = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(<script\b[^>]*>)([\s\S]*?)<\/script\s*>/gi, (_, open, code) => {
      const attrs = attributes(open.slice(7, -1));
      if (attrs.type === 'module' && !('src' in attrs)) moduleCode.push(code);
      return `${open}</script>`;
    })
    .replace(/(<style\b[^>]*>)[\s\S]*?<\/style\s*>/gi, '$1</style>');

  const ids = new Set();
  for (const [, rawTag, rawAttrs] of markup.matchAll(TAG)) {
    const tag = rawTag.toLowerCase();
    const attrs = attributes(rawAttrs);
    if (attrs.id) ids.add(attrs.id);
    if (tag === 'a' && attrs.name) ids.add(attrs.name);
    for (const [name, value] of Object.entries(attrs)) {
      if (REF_ATTRS.has(name) || (tag === 'object' && name === 'data')) refs.push({ tag, attr: name, value: value.trim() });
      if (name === 'srcset') {
        for (const candidate of value.split(',')) {
          const url = candidate.trim().split(/\s+/)[0];
          if (url) refs.push({ tag, attr: name, value: url });
        }
      }
    }
  }
  for (const code of moduleCode) {
    const imports = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])((?:\.{1,2})?\/[^"']+)\1/g;
    for (const [, , specifier] of code.matchAll(imports)) refs.push({ tag: 'script', attr: 'import', value: specifier });
  }
  return { refs, ids };
}

/** 'external' (another site), 'fragment' (this page), 'other' (mailto:, data: and the like) or 'local'. */
export function kindOf(value) {
  if (value.startsWith('#')) return 'fragment';
  if (/^(https?:)?\/\//i.test(value)) return 'external';
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return 'other';
  return 'local';
}

/** The base path as Vite takes it: '/' or '/name/' for an absolute build, null for a relative one ('./' or ''). */
export function normalizeBase(base) {
  const value = (base ?? '/').trim();
  if (value === '' || value === './' || value === '.') return null;
  if (!value.startsWith('/')) throw new Error(`BASE_PATH must be "./" or start with "/", got "${value}".`);
  return `/${value.replace(/^\/+|\/+$/g, '')}/`.replace(/^\/\/$/, '/');
}

// In a relative build the tree may sit at any depth, so it is resolved under a
// folder of its own: a link that climbs out of it, or starts at "/", is caught.
const RELATIVE_ROOT = '/-site-root-/';

/**
 * Where a local reference on `page` lands in the tree.
 * Returns `{ path, fragment }`, or `{ outside: true }` when it leaves the site.
 */
export function resolveLocal(page, value, base) {
  const prefix = base ?? RELATIVE_ROOT;
  let url;
  try {
    url = new URL(value, `http://site.invalid${prefix}${page}`);
  } catch {
    return { invalid: true };
  }
  if (url.host !== 'site.invalid' || !url.pathname.startsWith(prefix)) return { outside: true };
  let path;
  let fragment;
  try {
    path = decodeURIComponent(url.pathname.slice(prefix.length));
    fragment = decodeURIComponent(url.hash.slice(1));
  } catch {
    return { invalid: true };
  }
  return { path, fragment };
}

/**
 * Checks every reference of every HTML page in the tree.
 *
 * `base` is the BASE_PATH the site was built with. Returns the broken local
 * references (each with the page, the reference and why), the external links
 * (listed, never fetched), and counts.
 */
export function checkLinks(tree, { base = '/' } = {}) {
  const root = normalizeBase(base);
  const pages = tree.files.filter((file) => file.endsWith('.html'));
  const scans = new Map(pages.map((page) => [page, scanPage(tree.read(page))]));
  const broken = [];
  const external = [];
  let checked = 0;

  for (const page of pages) {
    const { refs, ids } = scans.get(page);
    for (const ref of refs) {
      const kind = kindOf(ref.value);
      if (ref.value === '' || kind === 'other') continue;
      if (kind === 'external') {
        external.push({ page, url: ref.value });
        continue;
      }
      checked++;
      const fail = (why) => broken.push({ page, ref: ref.value, attr: `${ref.tag} ${ref.attr}`, why });
      if (kind === 'fragment') {
        const id = safeDecode(ref.value.slice(1));
        if (id !== '' && id !== 'top' && !id.startsWith(':~:') && !ids.has(id)) fail(`no element with id "${id}" on this page`);
        continue;
      }
      const target = resolveLocal(page, ref.value, root);
      if (target.invalid) {
        fail('not a valid address');
        continue;
      }
      if (target.outside) {
        fail(root === null
          ? 'leaves the site: a site built with relative paths must not use a path that starts with "/" or climbs above its own folder'
          : `is outside the base path ${root} (was the site built with a different BASE_PATH?)`);
        continue;
      }
      let path = target.path;
      if (path === '' || path.endsWith('/')) path += 'index.html';
      else if (!tree.has(path) && tree.isDir(path)) path += '/index.html';
      if (!tree.has(path)) {
        fail(`no file ${path}`);
        continue;
      }
      const targetIds = scans.get(path)?.ids;
      if (target.fragment && targetIds && target.fragment !== 'top' && !target.fragment.startsWith(':~:') && !targetIds.has(target.fragment)) {
        fail(`no element with id "${target.fragment}" in ${path}`);
      }
    }
  }
  return { pages, broken, external, checked };
}

function safeDecode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

// ---------------------------------------------------------------- markers

/** The marker pattern of src/site/blocks.ts; scripts/site.spec.mjs checks that the two stay the same. */
export const MARKER = /<!--\s*uhp:([a-z0-9-]+)\s*-->/g;
/** Anything that looks like a marker, however it is spelled: none may reach a built page. */
const LEFTOVER = /<!--\s*uhp\s*:[\s\S]*?-->/gi;

/** The marker names in a source page, in order. */
export function markers(html) {
  return [...html.matchAll(MARKER)].map((match) => match[1]);
}

/** Marker comments still standing in a built page. */
export function leftoverMarkers(html) {
  return [...html.matchAll(LEFTOVER)].map((match) => match[0]);
}

const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Text as the renderers write it into a page, as a pattern. */
const written = (text) => escapeRe(String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

/**
 * For each marker, something only its rendered block puts on the page: an id
 * or class its renderer emits, or its text beside the words the source page
 * has around the marker. A new marker needs a line here; scripts/site.spec.mjs
 * fails until it has one, and checks each line against the real renderers.
 *
 * `version` is package.json's; `snapshot` is SNAPSHOT in src/edition.ts.
 */
export const EVIDENCE = {
  'version': ({ version }) => new RegExp(`Version ${escapeRe(version)}\\b`),
  'version-lower': ({ version }) => new RegExp(`\\bversion ${escapeRe(version)}\\b`),
  'snapshot': ({ snapshot }) => new RegExp(`Source snapshot &middot; ${written(snapshot)}`),
  'snapshot-name': ({ snapshot }) => new RegExp(written(snapshot)),
  'model-cards': () => /class="xp-models"/,
  'models-table': () => /<caption id="xp-models-caption">/,
  'fifths-table': () => /<caption id="xp-fifths-caption">/,
  'households-table': () => /<caption id="xp-households-caption">/,
  'board-examples': () => /class="xp-examples"/,
  'business-table': () => /<caption id="xp-business-caption">/,
  'statewide-estimates': () => /class="xp-est"/,
  'bridge': () => /class="xp-bridge"/,
  'statewide-scenarios': () => /class="xp-diverge"/,
  'raised': () => /class="xp-raised-title"/,
  'compare-models': () => /class="xp-cmp-model"/,
  'compare-models-table': () => /<caption id="cmp-models-caption">/,
  'compare-who-pays': () => /class="xp-cmp-chart-title"/,
  'compare-who-choices': () => /Tax returns that report a loss/,
  'compare-checks': () => /ours less the Board's, /,
  'compare-top1-start': () => /\$\d{1,3}(?:,\d{3})+\s+in 2026 dollars for the top 1%/,
};

/**
 * Compares a built page with its source: no marker comment may be left, and
 * each marker in the source must have left its block. Returns the problems as
 * sentences; an empty list is a pass.
 */
export function checkBlocks(sourceHtml, builtHtml, { version, snapshot }) {
  const problems = [];
  for (const comment of leftoverMarkers(builtHtml)) problems.push(`marker left unrendered: ${comment}`);
  for (const name of new Set(markers(sourceHtml))) {
    const evidence = EVIDENCE[name];
    if (!evidence) {
      problems.push(`the marker "uhp:${name}" has no line in EVIDENCE (scripts/lib/site.mjs), so its block cannot be checked`);
    } else if (name.startsWith('snapshot') && !snapshot) {
      problems.push(`the marker "uhp:${name}" needs SNAPSHOT from src/edition.ts, which could not be read`);
    } else if (!evidence({ version, snapshot }).test(builtHtml)) {
      problems.push(`the block for "uhp:${name}" is missing (looked for ${evidence({ version, snapshot })})`);
    }
  }
  return problems;
}

/** The source of each built page that Vite reads markers in, and of the static demo page. */
export const PAGES = {
  'index.html': 'index.html',
  'calculator/index.html': 'calculator/index.html',
  'compare/index.html': 'compare/index.html',
  'demo/index.html': 'public/demo/index.html',
};

/**
 * The whole check of a built site. `sources` maps each built page in PAGES to
 * its source HTML, `version` and `snapshot` are what the pages should name. Returns `{ problems, external, pages, checked }`; `problems`
 * are sentences that start with the page they are about.
 */
export function checkSite(tree, { base = '/', version, snapshot, sources }) {
  const problems = [];
  for (const [built, source] of Object.entries(PAGES)) {
    if (!tree.has(built)) {
      problems.push(`${built}: the page is missing from the build`);
      continue;
    }
    if (sources[built] === undefined) {
      problems.push(`${built}: its source ${source} could not be read`);
      continue;
    }
    for (const problem of checkBlocks(sources[built], tree.read(built), { version, snapshot })) problems.push(`${built}: ${problem}`);
  }
  // A page that is not in PAGES has no source to compare with, but still may not carry a marker.
  for (const page of tree.files.filter((file) => file.endsWith('.html') && !(file in PAGES))) {
    for (const comment of leftoverMarkers(tree.read(page))) problems.push(`${page}: marker left unrendered: ${comment}`);
  }
  const links = checkLinks(tree, { base });
  for (const { page, ref, attr, why } of links.broken) problems.push(`${page}: ${attr}="${ref}" ${why}`);
  return { problems, external: links.external, pages: links.pages, checked: links.checked };
}

/** SNAPSHOT as src/edition.ts states it, from the file's text; undefined when it is not there. */
export function snapshotIn(editionSource) {
  return editionSource.match(/^export const SNAPSHOT = (['"])(.+)\1;\s*$/m)?.[2];
}
