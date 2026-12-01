import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { blocks, renderBlocks } from '../src/site/blocks.ts';
import {
  EVIDENCE, MARKER, checkBlocks, checkLinks, checkSite, dirTree, kindOf, leftoverMarkers, markers, memoryTree, normalizeBase,
  resolveLocal, scanPage, snapshotIn,
} from './lib/site.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const { version } = JSON.parse(read('package.json'));
const snapshot = snapshotIn(read('src/edition.ts'));

/** A small site in the shape of dist/, built with relative paths. Everything in it resolves. */
const good = () => ({
  'index.html': `<!doctype html><html><head>
    <link rel="stylesheet" href="./assets/main.css">
    <script type="module" src="./assets/main.js"></script></head><body>
    <h1 id="top-title">Explainer</h1>
    <p class="xp-snapshot">Version ${version} &middot; Source snapshot</p>
    <div class="xp-models"></div>
    <a href="#sources">Sources</a> <a href="calculator/">Calculator</a> <a href="./compare/#who-pays">Who pays</a>
    <a href="https://www.oregon.gov/uhpgb/">The Board</a> <a href="mailto:">Write</a>
    <img src="assets/chart.svg" srcset="assets/chart.svg 1x, assets/chart-2x.svg 2x" alt="">
    <section id="sources"></section></body></html>`,
  'calculator/index.html': '<!doctype html><html><body><main id="calculator"></main><script type="module" src="../assets/calculator.js"></script></body></html>',
  'compare/index.html': `<!doctype html><html><body><p>Version ${version}</p><h2 id="who-pays">Who pays</h2><a href="../">Back</a></body></html>`,
  'demo/index.html': `<!doctype html><html><head><link rel="stylesheet" href="../lib/oregon-uhp.css"></head><body>
    <!-- An ordinary comment is fine. -->
    <pre><code>&lt;link rel="stylesheet" href="/your-path/oregon-uhp.css"&gt;</code></pre>
    <iframe src="../calculator/?theme=light"></iframe>
    <script type="module">
      import { mount } from '../lib/oregon-uhp.js';
      const page = '<a href="/not-a-link-in-the-page">text in a script</a>';
    </script></body></html>`,
  'assets/main.css': '', 'assets/main.js': '', 'assets/calculator.js': '', 'assets/chart.svg': '', 'assets/chart-2x.svg': '',
  'lib/oregon-uhp.css': '', 'lib/oregon-uhp.js': '',
});

/** The sources of those pages: the explainer and the comparison page carry markers. */
const sources = {
  'index.html': '<p class="xp-snapshot"><!-- uhp:version --> &middot; Source snapshot</p>\n<!-- uhp:model-cards -->',
  'calculator/index.html': '<main id="calculator"></main>',
  'compare/index.html': '<p><!-- uhp:version --></p>',
  'demo/index.html': '<main></main>',
};

describe('the references of a page', () => {
  it('reads href, src, srcset and inline module imports, and not comments, scripts or escaped code', () => {
    const { refs, ids } = scanPage(good()['demo/index.html']);
    expect(refs.map((r) => r.value)).toEqual(['../lib/oregon-uhp.css', '../calculator/?theme=light', '../lib/oregon-uhp.js']);
    expect(scanPage(good()['index.html']).refs.map((r) => r.value)).toContain('assets/chart-2x.svg');
    expect([...scanPage('<h2 id="a">x</h2><a name="b"></a><!-- <i id="c"> -->').ids]).toEqual(['a', 'b']);
    expect(ids.size).toBe(0);
  });

  it('tells a link to another site from a local one', () => {
    expect(kindOf('https://www.oregon.gov/uhpgb/')).toBe('external');
    expect(kindOf('//example.org/x')).toBe('external');
    expect(kindOf('#sources')).toBe('fragment');
    expect(kindOf('mailto:')).toBe('other');
    expect(kindOf('data:image/svg+xml,x')).toBe('other');
    expect(kindOf('../calculator/')).toBe('local');
    expect(kindOf('/oregon-uhp-explainer/assets/a.js')).toBe('local');
  });

  it('resolves against the base path the site was built with', () => {
    expect(normalizeBase('./')).toBe(null);
    expect(normalizeBase(undefined)).toBe('/');
    expect(normalizeBase('/oregon-uhp-explainer/')).toBe('/oregon-uhp-explainer/');
    expect(normalizeBase('/oregon-uhp-explainer')).toBe('/oregon-uhp-explainer/');
    expect(() => normalizeBase('site/')).toThrow(/BASE_PATH/);
    expect(resolveLocal('compare/index.html', '../assets/a.js?v=1#x', null)).toEqual({ path: 'assets/a.js', fragment: 'x' });
    expect(resolveLocal('index.html', '/oregon-uhp-explainer/assets/a.js', '/oregon-uhp-explainer/')).toEqual({ path: 'assets/a.js', fragment: '' });
    expect(resolveLocal('index.html', '/assets/a.js', '/oregon-uhp-explainer/')).toEqual({ outside: true });
    // In a relative build nothing may start at the server's root or climb out of the folder.
    expect(resolveLocal('index.html', '/assets/a.js', null)).toEqual({ outside: true });
    expect(resolveLocal('index.html', '../elsewhere/a.js', null)).toEqual({ outside: true });
  });
});

describe('the check of a built site', () => {
  it('passes a site where every marker is rendered and every reference resolves', () => {
    const result = checkSite(memoryTree(good()), { base: './', version, snapshot, sources });
    expect(result.problems).toEqual([]);
    expect(result.pages).toEqual(['calculator/index.html', 'compare/index.html', 'demo/index.html', 'index.html']);
    // Links to other sites are listed apart and never count as broken.
    expect(result.external).toEqual([{ page: 'index.html', url: 'https://www.oregon.gov/uhpgb/' }]);
  });

  it('catches one broken link and one leftover marker, and nothing else', () => {
    const bad = good();
    bad['index.html'] = bad['index.html'].replace('href="calculator/"', 'href="calculater/"');
    bad['compare/index.html'] = bad['compare/index.html'].replace(`Version ${version}`, `Version ${version} <!-- uhp:compare-models -->`);
    expect(checkSite(memoryTree(bad), { base: './', version, snapshot, sources }).problems).toEqual([
      'compare/index.html: marker left unrendered: <!-- uhp:compare-models -->',
      'index.html: a href="calculater/" no file calculater/index.html',
    ]);
  });

  it('catches a block that left nothing, a page that is missing and a marker with no evidence line', () => {
    const bad = good();
    bad['index.html'] = bad['index.html'].replace('<div class="xp-models"></div>', '');
    delete bad['demo/index.html'];
    const withNew = { ...sources, 'compare/index.html': '<p><!-- uhp:version --> <!-- uhp:not-a-known-block --></p>' };
    expect(checkSite(memoryTree(bad), { base: './', version, snapshot, sources: withNew }).problems).toEqual([
      'index.html: the block for "uhp:model-cards" is missing (looked for /class="xp-models"/)',
      'compare/index.html: the marker "uhp:not-a-known-block" has no line in EVIDENCE (scripts/lib/site.mjs), so its block cannot be checked',
      'demo/index.html: the page is missing from the build',
    ]);
    // However the comment is spelled, it may not reach a built page.
    expect(leftoverMarkers('<!--uhp:Models_Table--> <!-- UHP: x --> <!-- not one -->')).toEqual(['<!--uhp:Models_Table-->', '<!-- UHP: x -->']);
  });

  it('catches a missing script, stylesheet, image, module import, and a fragment with no id', () => {
    const tree = good();
    delete tree['assets/main.js'];
    delete tree['assets/main.css'];
    delete tree['assets/chart-2x.svg'];
    delete tree['lib/oregon-uhp.js'];
    tree['index.html'] = tree['index.html'].replace('href="#sources"', 'href="#sauces"').replace('#who-pays', '#who-pay');
    const found = checkLinks(memoryTree(tree), { base: './' }).broken.map((b) => `${b.page} ${b.attr} ${b.ref}: ${b.why}`);
    expect(found).toEqual([
      'demo/index.html script import ../lib/oregon-uhp.js: no file lib/oregon-uhp.js',
      'index.html link href ./assets/main.css: no file assets/main.css',
      'index.html script src ./assets/main.js: no file assets/main.js',
      'index.html a href #sauces: no element with id "sauces" on this page',
      'index.html a href ./compare/#who-pay: no element with id "who-pay" in compare/index.html',
      'index.html img srcset assets/chart-2x.svg: no file assets/chart-2x.svg',
    ]);
  });

  it('holds a site to its base path', () => {
    const absolute = { 'index.html': '<script src="/oregon-uhp-explainer/assets/a.js"></script><a href="/oregon-uhp-explainer/compare/">c</a>', 'compare/index.html': '', 'assets/a.js': '' };
    expect(checkLinks(memoryTree(absolute), { base: '/oregon-uhp-explainer/' }).broken).toEqual([]);
    // The same pages checked as a relative build, as the release ZIP is: they would break in a nested folder.
    const asRelative = checkLinks(memoryTree(absolute), { base: './' }).broken;
    expect(asRelative).toHaveLength(2);
    expect(asRelative[0].why).toMatch(/must not use a path that starts with "\/"/);
    expect(checkLinks(memoryTree(absolute), { base: '/' }).broken.map((b) => b.why)).toEqual([
      'no file oregon-uhp-explainer/assets/a.js', 'no file oregon-uhp-explainer/compare/index.html',
    ]);
  });

  it('reads a folder on disk the same way', () => {
    const dir = mkdtempSync(join(tmpdir(), 'uhp-site-spec-'));
    try {
      const deep = join(dir, 'a', 'b');
      for (const [path, text] of Object.entries(good())) {
        mkdirSync(join(deep, path, '..'), { recursive: true });
        writeFileSync(join(deep, path), text);
      }
      expect(checkSite(dirTree(deep), { base: './', version, snapshot, sources }).problems).toEqual([]);
      rmSync(join(deep, 'assets', 'calculator.js'));
      expect(checkSite(dirTree(deep), { base: './', version, snapshot, sources }).problems).toEqual([
        'calculator/index.html: script src="../assets/calculator.js" no file assets/calculator.js',
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('the markers, against the real renderers', () => {
  it('uses the marker pattern of src/site/blocks.ts', () => {
    expect(read('src/site/blocks.ts')).toContain(`const MARKER = ${MARKER.toString()};`);
    expect(markers('<p><!-- uhp:version --></p><!--uhp:models-table-->')).toEqual(['version', 'models-table']);
  });

  it('has an evidence line for every block', () => {
    expect(Object.keys(blocks).filter((name) => !EVIDENCE[name])).toEqual([]);
    expect(snapshot).toBeTruthy();
  });

  // Evidence that another block on the same page also leaves, so taking this one block away is not seen by it alone.
  // A marker left unrendered is still caught: these only matter if a renderer returned nothing.
  const SHARED = new Set(['snapshot-name']);

  for (const page of ['index.html', 'compare/index.html']) {
    const source = read(page);
    const names = [...new Set(markers(source))];

    it(`${page}: finds every block in the rendered page`, () => {
      expect(names.length).toBeGreaterThan(0);
      expect(checkBlocks(source, renderBlocks(source), { version, snapshot })).toEqual([]);
    });

    it(`${page}: misses each block when its marker renders nothing`, () => {
      for (const name of names) {
        const without = renderBlocks(source.replace(new RegExp(`<!--\\s*uhp:${name}\\s*-->`, 'g'), ''));
        const problems = checkBlocks(source, without, { version, snapshot });
        if (SHARED.has(name) && problems.length === 0) continue;
        expect(problems, name).toHaveLength(1);
        expect(problems[0]).toContain(`"uhp:${name}"`);
      }
    });

    it(`${page}: reports every marker when the page is not rendered at all`, () => {
      const problems = checkBlocks(source, source, { version, snapshot });
      expect(problems.filter((p) => p.startsWith('marker left unrendered'))).toHaveLength(markers(source).length);
    });
  }
});
