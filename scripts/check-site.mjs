// Checks the built site in dist/ before it is deployed or packed:
//
//   npm run build && npm run pdf && npm run site:check
//
// For each built page (the explainer, calculator/, compare/ and demo/):
//   - no "<!-- uhp:… -->" marker comment is left, and every marker in the
//     page's source has left its generated block;
//   - every local link, script, stylesheet, image and "#fragment" lands on a
//     file (and an id) that is in dist/.
// Links to other sites are counted and, with --external, listed. They are never
// fetched. The explainer links to its own PDF, so "npm run pdf" comes first.
//
// Set BASE_PATH as for the build (for example BASE_PATH=./ npm run site:check),
// and pass another folder to check it in place of dist/.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES, checkSite, dirTree, snapshotIn } from './lib/site.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const listExternal = args.includes('--external');
const dir = resolve(args.find((arg) => !arg.startsWith('--')) ?? join(ROOT, 'dist'));
const base = process.env.BASE_PATH ?? '/';

if (!existsSync(join(dir, 'index.html'))) {
  console.error(`${dir} has no index.html. Run "npm run build" first.`);
  process.exit(1);
}

const sources = {};
for (const [built, source] of Object.entries(PAGES)) {
  if (existsSync(join(ROOT, source))) sources[built] = readFileSync(join(ROOT, source), 'utf8');
}
const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const edition = join(ROOT, 'src', 'edition.ts');
const snapshot = existsSync(edition) ? snapshotIn(readFileSync(edition, 'utf8')) : undefined;

let result;
try {
  result = checkSite(dirTree(dir), { base, version, snapshot, sources });
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const sites = new Set(result.external.map(({ url }) => url.replace(/^(?:https?:)?\/\/([^/?#]+).*$/i, '$1')));
console.log(`${result.pages.length} pages, ${result.checked} local references checked (BASE_PATH ${JSON.stringify(base)}).`);
console.log(`${result.external.length} links to ${sites.size} other sites, not fetched${listExternal ? ':' : ' (list them with --external).'}`);
if (listExternal) {
  for (const url of [...new Set(result.external.map((link) => link.url))].sort()) console.log(`  ${url}`);
}
if (result.problems.length) {
  console.error(`\n${result.problems.length} problem${result.problems.length === 1 ? '' : 's'}:`);
  for (const problem of result.problems) console.error(`  ${problem}`);
  if (result.problems.some((problem) => problem.endsWith('no file oregon-uhp-explainer.pdf'))) {
    console.error('The PDF is made after the build: run "npm run pdf", then check again.');
  }
  process.exit(1);
}
console.log('Every marker is rendered and every local reference resolves.');
