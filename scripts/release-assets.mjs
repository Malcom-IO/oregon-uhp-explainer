// Assembles the files a release publishes into release/, from a finished build:
//
//   BASE_PATH=./ npm run build && npm run pdf && npm run release:assets
//
// (BASE_PATH=./ builds with relative paths, so the site in the ZIP works at any address.)
//
// release/ then holds the calculator library (oregon-uhp.js, .css, .d.ts), the
// PDF of the explainer, a ZIP of the whole built site to host, SHA256SUMS for
// all of them, and notes.md, the CHANGELOG entry for this version. The release
// workflow (.github/workflows/release.yml) runs this and publishes the folder;
// run it locally to see exactly what a release would contain.
//
// With RELEASE_TAG set (as the workflow does), it refuses to run unless the tag
// is "v" plus the version in package.json, CITATION.cff and the top CHANGELOG
// entry, so a release cannot go out under a number the files do not carry.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, 'release');
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

function fail(message) {
  console.error(message);
  process.exit(1);
}

const version = JSON.parse(read('package.json')).version;
const cited = read('CITATION.cff').match(/^version:\s*"?([^"\n]+)"?\s*$/m)?.[1];
const changelog = read('CHANGELOG.md');
const entry = changelog.match(/^## (\S+) · ([^\n]+)\n([\s\S]*?)(?=^## |(?![\s\S]))/m);
if (!entry) fail('CHANGELOG.md has no "## <version> · <snapshot>" entry.');
const [, logged, snapshot, body] = entry;
if (cited !== version || logged !== version) {
  fail(`Versions disagree: package.json ${version}, CITATION.cff ${cited}, CHANGELOG.md ${logged}.`);
}
const tag = process.env.RELEASE_TAG;
if (tag && tag !== `v${version}`) fail(`The tag ${tag} does not match version ${version}; expected v${version}.`);

const needed = [
  'index.html', 'lib/oregon-uhp.js', 'lib/oregon-uhp.css', 'lib/oregon-uhp.d.ts',
  'lib/explainer.js', 'lib/explainer.css', 'lib/explainer.d.ts', 'lib/households.js', 'lib/households.d.ts',
  'oregon-uhp-explainer.pdf',
];
for (const file of needed) {
  if (!existsSync(join(DIST, file))) fail(`dist/${file} is missing. Run "npm run build" and "npm run pdf" first.`);
}
if (!read('dist/lib/oregon-uhp.js').includes(`calculator ${version} `)) {
  fail(`dist/lib/oregon-uhp.js does not carry version ${version} in its banner; rebuild.`);
}
if (!read('dist/index.html').includes(`Version ${version} `)) {
  fail(`dist/index.html does not show version ${version}; rebuild.`);
}
// The explainer page module must load on its own, name this version, and hold the page with nothing left to fill in.
const explainer = await import(pathToFileURL(join(DIST, 'lib/explainer.js')).href);
const explainerPage = explainer.explainerHtml();
if (explainer.version !== version || !explainerPage.includes(`Version ${version} `)) {
  fail(`dist/lib/explainer.js does not carry version ${version}; rebuild.`);
}
if (!explainerPage.startsWith('<div class="uhp-page"') || explainerPage.includes('<!--') || /<script/.test(explainerPage)) {
  fail('dist/lib/explainer.js does not hold the page as one finished element; rebuild.');
}
// The data module stands alone: it names this version and brings no page, calculator or browser code with it.
const households = await import(pathToFileURL(join(DIST, 'lib/households.js')).href);
if (households.version !== version || households.exampleHouseholds?.length !== 12) {
  fail(`dist/lib/households.js does not carry version ${version} and twelve households; rebuild.`);
}
if (/\bdocument\.|\bwindow\.|uhp-root|\bimport\b|from\s*["']\.\.?\//.test(read('dist/lib/households.js'))) {
  fail('dist/lib/households.js must be data only: no page or calculator code, and no import of another file.');
}
if (!read('dist/lib/explainer.js').includes('from "./oregon-uhp.js"') || read('dist/lib/explainer.css').includes('.uhp-bill-amount')) {
  fail('dist/lib/explainer.js must import the calculator from oregon-uhp.js, not carry a second copy.');
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
const site = `oregon-uhp-explainer-${version}-site`;
const files = {
  'oregon-uhp.js': 'lib/oregon-uhp.js',
  'oregon-uhp.css': 'lib/oregon-uhp.css',
  'oregon-uhp.d.ts': 'lib/oregon-uhp.d.ts',
  [`oregon-uhp-explainer-${version}.pdf`]: 'oregon-uhp-explainer.pdf',
};
for (const [name, from] of Object.entries(files)) cpSync(join(DIST, from), join(OUT, name));

// The built site in a folder named for the version, so it unpacks into one place.
const staging = join(OUT, site);
cpSync(DIST, staging, { recursive: true });
execFileSync('zip', ['-qrX', `${site}.zip`, site], { cwd: OUT });
rmSync(staging, { recursive: true });

// The npm package: the same three calculator files and the explainer page module, with a
// package.json and README. Published from the release workflow (which stages it; a maintainer approves it on npm).
const pkg = join(OUT, 'npm');
mkdirSync(pkg);
for (const name of ['oregon-uhp.js', 'oregon-uhp.css', 'oregon-uhp.d.ts']) cpSync(join(OUT, name), join(pkg, name));
for (const name of ['explainer.js', 'explainer.css', 'explainer.d.ts']) cpSync(join(DIST, 'lib', name), join(pkg, name));
// The example households as data, for a site that lays the table out itself.
for (const name of ['households.js', 'households.d.ts']) cpSync(join(DIST, 'lib', name), join(pkg, name));
cpSync(join(ROOT, 'LICENSE'), join(pkg, 'LICENSE'));
// The page's text is under CC BY 4.0, apart from the code's MIT license.
cpSync(join(ROOT, 'LICENSE-CONTENT.md'), join(pkg, 'LICENSE-CONTENT.md'));
// The package's README links to this version's own files, not to whatever the default branch holds later.
writeFileSync(join(pkg, 'README.md'), readFileSync(join(ROOT, 'npm/README.md'), 'utf8')
  .split('https://github.com/Malcom-IO/oregon-uhp-explainer/blob/main/').join(`https://github.com/Malcom-IO/oregon-uhp-explainer/blob/v${version}/`));
const repo = 'https://github.com/Malcom-IO/oregon-uhp-explainer';
writeFileSync(join(pkg, 'package.json'), `${JSON.stringify({
  name: 'oregon-uhp-explainer',
  version,
  description: `Unofficial explainer for Oregon's proposed Universal Health Plan: a calculator of what households and employers would pay under the Board's five financing models, the explainer page itself for other sites to reuse, and its example households as data (${snapshot} snapshot).`,
  license: 'MIT AND CC-BY-4.0',
  author: 'Marcus Malcom (Malcom IO LLC)',
  homepage: 'https://malcom-io.github.io/oregon-uhp-explainer/',
  repository: { type: 'git', url: `git+${repo}.git` },
  bugs: { url: `${repo}/issues` },
  keywords: ['oregon', 'health-policy', 'universal-health-care', 'calculator', 'civic-tech'],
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
  sideEffects: ['*.css'],
  files: ['oregon-uhp.js', 'oregon-uhp.css', 'oregon-uhp.d.ts', 'explainer.js', 'explainer.css', 'explainer.d.ts', 'households.js', 'households.d.ts', 'LICENSE-CONTENT.md'],
}, null, 2)}\n`);

const assets = [...Object.keys(files), `${site}.zip`].sort();
const sums = assets.map((name) => `${createHash('sha256').update(readFileSync(join(OUT, name))).digest('hex')}  ${name}`);
writeFileSync(join(OUT, 'SHA256SUMS'), `${sums.join('\n')}\n`);

// Links in the changelog are relative to the repository; in release notes they must be full addresses.
const repoFile = `https://github.com/Malcom-IO/oregon-uhp-explainer/blob/v${version}/`;
const notesBody = body.trim().replace(/\]\((?!https?:|mailto:|#|\/)([^)]+)\)/g, (_, path) => `](${repoFile}${path})`);
writeFileSync(join(OUT, 'notes.md'), `**Source snapshot: ${snapshot}.**

${notesBody}

### Files

- \`oregon-uhp.js\`, \`oregon-uhp.css\` and \`oregon-uhp.d.ts\`: the calculator as a module. See [docs/reuse.md](https://github.com/Malcom-IO/oregon-uhp-explainer/blob/v${version}/docs/reuse.md).
- \`oregon-uhp-explainer-${version}.pdf\`: the explainer page as a PDF.
- \`${site}.zip\`: the whole site, built with relative paths so it works at any address. Unzip it and serve the folder; nothing on it calls out to another server.
- \`SHA256SUMS\`: a checksum for each file. Check a copy with \`shasum -a 256 -c SHA256SUMS\`.
`);

console.log(`release/ for ${version} (${snapshot}):\n${sums.map((line) => `  ${line.slice(66)}`).join('\n')}`);
