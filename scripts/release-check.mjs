// Tries out what a release would publish, before anything is published:
//
//   BASE_PATH=./ npm run build && npm run pdf && npm run release:assets && npm run release:check
//
// 1. The site ZIP is unpacked into a nested folder (…/a/b/) and checked like
//    dist/: every marker rendered, every local link, script, stylesheet and
//    image a file inside the unpacked folder. A site built with BASE_PATH=./
//    must work at any depth, so a path that starts with "/" fails here.
// 2. The npm package in release/npm is packed as npm would publish it, and the
//    tarball is installed, without the network or install scripts, into an
//    empty project. Every target of the package.json's main, module, types and
//    exports must be a file in the tarball; all three entry points must import in
//    Node (oregon-uhp-explainer, oregon-uhp-explainer/explainer and
//    oregon-uhp-explainer/households) and both stylesheets must resolve.
//
// Nothing is published, and nothing outside a temporary folder is written. The
// release workflow runs this before it publishes; it works the same locally.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPackage } from './lib/release.mjs';
import { PAGES, checkSite, dirTree, snapshotIn } from './lib/site.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
// UHP_RELEASE_DIR points the check at another folder in the shape of release/.
const RELEASE = process.env.UHP_RELEASE_DIR ?? join(ROOT, 'release');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const problems = [];
const tmp = mkdtempSync(join(tmpdir(), 'uhp-release-check-'));
try {
  if (!existsSync(join(RELEASE, 'npm', 'package.json'))) {
    throw new Error('release/ is missing or incomplete. Run "npm run release:assets" first (after "BASE_PATH=./ npm run build" and "npm run pdf").');
  }
  const { version } = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

  // ---------------------------------------------------------- the site ZIP
  const site = `oregon-uhp-explainer-${version}-site`;
  const zips = readdirSync(RELEASE).filter((name) => name.endsWith('.zip'));
  if (zips.length !== 1 || zips[0] !== `${site}.zip`) {
    throw new Error(`release/ should hold exactly ${site}.zip; found ${zips.join(', ') || 'no ZIP'}. Run "npm run release:assets" again.`);
  }
  const nested = join(tmp, 'a', 'b');
  mkdirSync(nested, { recursive: true });
  execFileSync('unzip', ['-q', join(RELEASE, `${site}.zip`), '-d', nested]);
  const unpacked = readdirSync(nested);
  if (unpacked.length !== 1 || unpacked[0] !== site) {
    problems.push(`The ZIP should unpack into one folder named ${site}; it unpacked ${unpacked.join(', ')}.`);
  } else {
    const sources = {};
    for (const [built, source] of Object.entries(PAGES)) sources[built] = readFileSync(join(ROOT, source), 'utf8');
    const edition = join(ROOT, 'src', 'edition.ts');
    const snapshot = existsSync(edition) ? snapshotIn(readFileSync(edition, 'utf8')) : undefined;
    const result = checkSite(dirTree(join(nested, site)), { base: './', version, snapshot, sources });
    for (const problem of result.problems) problems.push(`site ZIP, ${problem}`);
    console.log(`Site ZIP unpacked into a/b/${site}: ${result.pages.length} pages, ${result.checked} local references checked.`);
  }

  // ------------------------------------------------------- the npm package
  const pkg = JSON.parse(readFileSync(join(RELEASE, 'npm', 'package.json'), 'utf8'));
  if (pkg.version !== version) problems.push(`release/npm/package.json says ${pkg.version}, package.json says ${version}. Run "npm run release:assets" again.`);
  // The tarball as npm would publish it: "files" decides what is in it, so an export can be in the folder and still be left out.
  const packed = JSON.parse(execFileSync(npm, ['pack', join(RELEASE, 'npm'), '--pack-destination', tmp, '--json', '--ignore-scripts'], { encoding: 'utf8' }))[0];
  const inTarball = new Set(packed.files.map((file) => file.path));
  const packageProblems = checkPackage(pkg, (path) => inTarball.has(path));
  for (const problem of packageProblems) problems.push(`npm package: ${problem}`);
  console.log(`npm package ${pkg.name}@${pkg.version} packed: ${packed.files.length} files (${[...inTarball].sort().join(', ')}).`);

  if (packageProblems.length === 0) {
    const project = join(tmp, 'project');
    mkdirSync(project);
    writeFileSync(join(project, 'package.json'), `${JSON.stringify({ name: 'release-check', version: '0.0.0', private: true, type: 'module' })}\n`);
    const install = spawnSync(npm, ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', join(tmp, packed.filename)], { cwd: project, encoding: 'utf8' });
    if (install.status !== 0) {
      problems.push(`npm package: installing the tarball into an empty project failed:\n${install.stdout}${install.stderr}`);
    } else {
      // Runs inside the empty project, so the names resolve the way they would for someone who installed the package.
      writeFileSync(join(project, 'check.mjs'), `
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const want = ${JSON.stringify({ version })};
const failures = [];
const report = [];
for (const [name, needs] of [['oregon-uhp-explainer', ['mount']], ['oregon-uhp-explainer/explainer', ['explainerHtml', 'enhanceExplainer', 'version']], ['oregon-uhp-explainer/households', ['exampleHouseholds', 'examplePrivateRate', 'version']]]) {
  try {
    const module = await import(name);
    const missing = needs.filter((key) => !(key in module));
    if (missing.length) failures.push(name + ' imports but does not export ' + missing.join(', '));
    if ('version' in module && needs.includes('version') && module.version !== want.version) failures.push(name + ' says version ' + module.version + ', expected ' + want.version);
    report.push(name + ' imports (' + Object.keys(module).length + ' exports)');
  } catch (error) {
    failures.push(name + ' does not import in Node: ' + error.message);
  }
}
for (const name of ['oregon-uhp-explainer/oregon-uhp.css', 'oregon-uhp-explainer/explainer.css', 'oregon-uhp-explainer/package.json']) {
  try {
    const file = fileURLToPath(import.meta.resolve(name));
    if (!existsSync(file) || statSync(file).size === 0) failures.push(name + ' resolves to ' + file + ', which is missing or empty');
    else report.push(name + ' resolves');
  } catch (error) {
    failures.push(name + ' does not resolve: ' + error.message);
  }
}
console.log(JSON.stringify({ failures, report }));
`);
      const run = spawnSync(process.execPath, ['check.mjs'], { cwd: project, encoding: 'utf8' });
      let outcome;
      try {
        outcome = JSON.parse(run.stdout.trim().split('\n').at(-1));
      } catch {
        problems.push(`npm package: the import check did not finish:\n${run.stdout}${run.stderr}`);
      }
      if (outcome) {
        for (const failure of outcome.failures) problems.push(`npm package: ${failure}`);
        console.log(`Installed in an empty project: ${outcome.report.join('; ')}.`);
      }
    }
  }
} catch (error) {
  problems.push(error.message);
} finally {
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
}

if (problems.length) {
  console.error(`\nThe release check found ${problems.length} problem${problems.length === 1 ? '' : 's'}; nothing was published:`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log('The release files pass: the site ZIP works from a nested folder and the npm package installs and imports.');
