import { readFileSync } from 'node:fs';
import { SAME_EVERY_BUILD, checkPackage, comparePackage, compareRelease, explainStageFailure, exportTargets, npmVersionState, parseSums } from './lib/release.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** The package.json scripts/release-assets.mjs writes, as far as the checks read it. */
const pkg = () => ({
  name: 'oregon-uhp-explainer',
  version: '1.2.3',
  type: 'module',
  main: './oregon-uhp.js',
  module: './oregon-uhp.js',
  types: './oregon-uhp.d.ts',
  exports: {
    '.': { types: './oregon-uhp.d.ts', import: './oregon-uhp.js', default: './oregon-uhp.js' },
    './oregon-uhp.css': './oregon-uhp.css',
    './explainer': { types: './explainer.d.ts', import: './explainer.js', default: './explainer.js' },
    './explainer.css': './explainer.css',
    './households': { types: './households.d.ts', import: './households.js', default: './households.js' },
    './package.json': './package.json',
  },
  files: ['oregon-uhp.js', 'oregon-uhp.css', 'oregon-uhp.d.ts', 'explainer.js', 'explainer.css', 'explainer.d.ts', 'households.js', 'households.d.ts', 'LICENSE-CONTENT.md'],
});
const packed = ['package.json', 'README.md', 'LICENSE', 'LICENSE-CONTENT.md', 'oregon-uhp.js', 'oregon-uhp.css', 'oregon-uhp.d.ts', 'explainer.js', 'explainer.css', 'explainer.d.ts', 'households.js', 'households.d.ts'];
const has = (files) => (path) => files.includes(path);

describe('the npm package', () => {
  it('lists every file the package.json points at', () => {
    expect(exportTargets(pkg()).map((t) => `${t.from} ${t.target}`)).toEqual([
      'main ./oregon-uhp.js', 'module ./oregon-uhp.js', 'types ./oregon-uhp.d.ts',
      'exports["."].types ./oregon-uhp.d.ts', 'exports["."].import ./oregon-uhp.js', 'exports["."].default ./oregon-uhp.js',
      'exports["./oregon-uhp.css"] ./oregon-uhp.css',
      'exports["./explainer"].types ./explainer.d.ts', 'exports["./explainer"].import ./explainer.js', 'exports["./explainer"].default ./explainer.js',
      'exports["./explainer.css"] ./explainer.css',
      'exports["./households"].types ./households.d.ts', 'exports["./households"].import ./households.js', 'exports["./households"].default ./households.js',
      'exports["./package.json"] ./package.json',
    ]);
  });

  it('passes the package as it is published', () => {
    expect(checkPackage(pkg(), has(packed))).toEqual([]);
  });

  it('checks the exports the release script really writes', () => {
    // The fixture above must not drift from scripts/release-assets.mjs: each export line is in its text.
    const script = read('scripts/release-assets.mjs');
    for (const [key, value] of Object.entries(pkg().exports)) {
      const written = typeof value === 'string' ? `'${key}': '${value}'` : `'${key}': { types: '${value.types}', import: '${value.import}', default: '${value.default}' }`;
      expect(script).toContain(written);
    }
  });

  it('fails on an export whose file is not in the tarball', () => {
    // explainer.css exists in the folder but "files" leaves it out of the tarball.
    expect(checkPackage(pkg(), has(packed.filter((f) => f !== 'explainer.css')))).toEqual([
      'exports["./explainer.css"] points at ./explainer.css, which is not in the package.',
      '"files" lists explainer.css, which is not in the package.',
    ]);
    const renamed = pkg();
    renamed.exports['./explainer'].import = './explainer.mjs';
    expect(checkPackage(renamed, has(packed))).toEqual(['exports["./explainer"].import points at ./explainer.mjs, which is not in the package.']);
    const noTypes = pkg();
    noTypes.types = './index.d.ts';
    expect(checkPackage(noTypes, has(packed))).toEqual(['types points at ./index.d.ts, which is not in the package.']);
  });

  it('fails on a dependency, a missing entry point and a private package', () => {
    const withDependency = { ...pkg(), dependencies: { 'left-pad': '^1.0.0' } };
    expect(checkPackage(withDependency, has(packed))).toEqual(['package.json has dependencies (left-pad); the package is published with none.']);
    const noExplainer = pkg();
    delete noExplainer.exports['./explainer'];
    expect(checkPackage(noExplainer, has(packed))).toEqual(['exports has no "./explainer" entry.']);
    expect(checkPackage({ ...pkg(), private: true }, has(packed))).toEqual(['package.json is marked private, so npm would refuse it.']);
  });
});

describe('a Release that already exists', () => {
  const h = (letter) => letter.repeat(64);
  const names = ['SHA256SUMS', 'oregon-uhp-explainer-1.2.3-site.zip', 'oregon-uhp-explainer-1.2.3.pdf', 'oregon-uhp.css', 'oregon-uhp.d.ts', 'oregon-uhp.js'];
  const sums = (zip, pdf, js = h('3')) => parseSums(
    `${zip}  oregon-uhp-explainer-1.2.3-site.zip\n${pdf}  oregon-uhp-explainer-1.2.3.pdf\n${h('1')}  oregon-uhp.css\n${h('2')}  oregon-uhp.d.ts\n${js}  oregon-uhp.js\n`,
  );
  const local = () => ({ names, sums: sums(h('a'), h('b')) });
  // The published Release: the same library, and a PDF and ZIP from an earlier build of the same tag.
  const published = () => ({
    isDraft: false,
    assets: names.map((name) => ({ name })),
    sums: sums(h('c'), h('d')),
    hashes: new Map([['oregon-uhp.css', h('1')], ['oregon-uhp.d.ts', h('2')], ['oregon-uhp.js', h('3')]]),
  });

  it('reads a SHA256SUMS file and refuses a line that is not one', () => {
    expect([...sums(h('a'), h('b'))].slice(0, 1)).toEqual([['oregon-uhp-explainer-1.2.3-site.zip', h('a')]]);
    expect(() => parseSums('not a checksum line\n')).toThrow(/not "hash  name"/);
  });

  it('is accepted when the library matches, whatever the PDF and ZIP hash to', () => {
    const { problems, notes } = compareRelease(local(), published());
    expect(problems).toEqual([]);
    expect(notes).toEqual([
      'oregon-uhp.js, oregon-uhp.css, oregon-uhp.d.ts: compared by SHA-256 with this build.',
      'oregon-uhp-explainer-1.2.3-site.zip, oregon-uhp-explainer-1.2.3.pdf: compared by name only. A PDF and a ZIP differ byte for byte from one build to the next, so the published ones stand and this build\'s copies are discarded.',
    ]);
    expect(SAME_EVERY_BUILD).toEqual(['oregon-uhp.js', 'oregon-uhp.css', 'oregon-uhp.d.ts']);
  });

  it('is refused when it lacks a file', () => {
    const release = published();
    release.assets = release.assets.filter((a) => a.name !== 'oregon-uhp-explainer-1.2.3.pdf');
    expect(compareRelease(local(), release).problems).toEqual([
      'The Release exists but lacks oregon-uhp-explainer-1.2.3.pdf. It is left as it is; see "If a release fails partway" in docs/releasing.md.',
    ]);
    const noSums = published();
    noSums.assets = noSums.assets.filter((a) => a.name !== 'SHA256SUMS');
    noSums.sums = null;
    expect(compareRelease(local(), noSums).problems).toHaveLength(1);
  });

  it('is refused when its library is not the one this build made', () => {
    const recorded = published();
    recorded.sums = sums(h('c'), h('d'), h('9'));
    expect(compareRelease(local(), recorded).problems).toEqual([
      `oregon-uhp.js: the Release's SHA256SUMS says ${h('9')}, this build made ${h('3')}. The tag builds a different library than the one published.`,
    ]);
    // The checksum file agrees but the file itself was swapped.
    const swapped = published();
    swapped.hashes.set('oregon-uhp.css', h('9'));
    expect(compareRelease(local(), swapped).problems).toEqual([
      `oregon-uhp.css: the file downloaded from the Release hashes to ${h('9')}, this build made ${h('1')}.`,
    ]);
    const notDownloaded = published();
    notDownloaded.hashes.delete('oregon-uhp.d.ts');
    expect(compareRelease(local(), notDownloaded).problems).toHaveLength(1);
  });

  it('is refused when a file does not match the Release\'s own checksums, or the checksums lack a line', () => {
    const release = published();
    release.assets = release.assets.map((a) => (a.name.endsWith('.pdf') ? { ...a, digest: `sha256:${h('e')}` } : { ...a, digest: null }));
    expect(compareRelease(local(), release).problems).toEqual([
      `oregon-uhp-explainer-1.2.3.pdf on the Release does not match the Release's own SHA256SUMS (GitHub reports ${h('e')}, SHA256SUMS says ${h('d')}).`,
    ]);
    const agrees = published();
    agrees.assets = agrees.assets.map((a) => (a.name.endsWith('.pdf') ? { ...a, digest: `sha256:${h('d')}` } : a));
    expect(compareRelease(local(), agrees).problems).toEqual([]);
    const short = published();
    short.sums.delete('oregon-uhp-explainer-1.2.3-site.zip');
    expect(compareRelease(local(), short).problems).toEqual(["The Release's SHA256SUMS has no line for oregon-uhp-explainer-1.2.3-site.zip."]);
  });

  it('is refused as a draft, and only notes a file it has beyond this build\'s', () => {
    const draft = compareRelease(local(), { ...published(), isDraft: true });
    expect(draft.problems).toHaveLength(1);
    expect(draft.problems[0]).toMatch(/is a draft.*never public.*Delete the draft/);
    const extra = published();
    extra.assets.push({ name: 'errata.txt' });
    const result = compareRelease(local(), extra);
    expect(result.problems).toEqual([]);
    expect(result.notes[0]).toBe('The Release also carries errata.txt, which this build does not make. Left as it is.');
  });
});

describe('a version already on npm', () => {
  const body = { name: 'oregon-uhp-explainer', versions: { '0.3.0': {} } };

  it('is told from one that is not, and never guessed', () => {
    expect(npmVersionState({ status: 200, body }, 'oregon-uhp-explainer', '0.3.0')).toBe('published');
    expect(npmVersionState({ status: 200, body }, 'oregon-uhp-explainer', '1.0.0')).toBe('absent');
    expect(npmVersionState({ status: 404, body: null }, 'oregon-uhp-explainer', '1.0.0')).toBe('absent');
    // "toString" is on every object; it is not a version.
    expect(npmVersionState({ status: 200, body }, 'oregon-uhp-explainer', 'toString')).toBe('absent');
    expect(() => npmVersionState({ status: 503, body: null }, 'oregon-uhp-explainer', '1.0.0')).toThrow(/HTTP 503/);
    expect(() => npmVersionState({ status: 200, body: { error: 'not found' } }, 'oregon-uhp-explainer', '1.0.0')).toThrow(/not a package document/);
    expect(() => npmVersionState({ status: 200, body: { ...body, name: 'another-package' } }, 'oregon-uhp-explainer', '0.3.0')).toThrow(/not a package document/);
  });

  it('is compared file by file with this build', () => {
    const built = new Map([['package.json', 'p'], ['oregon-uhp.js', 'j'], ['explainer.css', 'c']]);
    expect(comparePackage(built, new Map(built))).toEqual([]);
    expect(comparePackage(built, new Map([['package.json', 'p'], ['oregon-uhp.js', 'other'], ['README.md', 'r']]))).toEqual([
      'oregon-uhp.js differs from the published one.',
      "explainer.css is in this build's package but not in the published one.",
      "README.md is in the published package but not in this build's.",
    ]);
  });

  it('explains a failed staging by what npm printed', () => {
    const about = { name: 'oregon-uhp-explainer', version: '1.0.0' };
    expect(explainStageFailure('npm error code E401\nnpm error Unable to authenticate, your authentication token seems to be invalid.', about)).toMatch(/trusted publisher has most likely expired/);
    expect(explainStageFailure('npm error code E409\nnpm error 409 Conflict', about)).toMatch(/npm stage list oregon-uhp-explainer.*if 1\.0\.0 is listed, nothing is missing/);
    expect(explainStageFailure('npm error code E403\nnpm error 403 Forbidden', about)).toMatch(/trusted publisher names organization/);
    expect(explainStageFailure('npm error code ECONNRESET', about)).toMatch(/npm's own message is above/);
    expect(explainStageFailure('', about)).toMatch(/Fix the cause and re-run this job/);
  });
});
