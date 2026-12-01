// Tells the release workflow which of its publishing steps are still to do, so
// a run that failed partway can be run again without touching what is already
// public. It only reads: it never creates, changes or deletes a Release or a
// package. The two steps that publish stay in .github/workflows/release.yml.
//
//   node scripts/release-state.mjs github        needs RELEASE_TAG and GH_TOKEN (the gh CLI)
//     No Release for the tag: writes "release=missing" to $GITHUB_OUTPUT.
//     A Release that carries the files this build made, with the same library
//     files: writes "release=present". Anything else stops the run.
//
//   node scripts/release-state.mjs npm
//     The version is not public on npm: writes "npm=absent".
//     It is public and holds the same files as this build: "npm=published".
//     It is public and differs: stops the run.
//
//   node scripts/release-state.mjs stage-failed <log file>
//     Says what a failed "npm stage publish" most likely means, and exits 1.
//
// Run after "npm run release:assets", which makes release/.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SAME_EVERY_BUILD, comparePackage, compareRelease, explainStageFailure, npmVersionState, parseSums } from './lib/release.mjs';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
// UHP_RELEASE_DIR points the script at a copy of release/, to try it without a build.
const RELEASE = process.env.UHP_RELEASE_DIR ?? join(ROOT, 'release');
const REGISTRY = 'https://registry.npmjs.org';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function stop(message) {
  // One line, so GitHub shows it whole on the run's summary page.
  console.error(`::error::${message.replace(/\r?\n/g, ' ')}`);
  process.exit(1);
}
function output(name, value) {
  console.log(`${name}=${value}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}
const notice = (message) => console.log(`::notice::${message}`);

function needRelease() {
  if (!existsSync(join(RELEASE, 'SHA256SUMS')) || !existsSync(join(RELEASE, 'npm', 'package.json'))) {
    stop('release/ is missing or incomplete; "npm run release:assets" must run first.');
  }
}

function github() {
  const tag = process.env.RELEASE_TAG;
  if (!tag) stop('RELEASE_TAG is not set.');
  needRelease();
  const view = spawnSync('gh', ['release', 'view', tag, '--json', 'tagName,isDraft,assets'], { encoding: 'utf8' });
  if (view.error) stop(`Could not run the gh CLI: ${view.error.message}`);
  if (view.status !== 0) {
    // Only gh's own "release not found" means there is none; any other failure is not an answer.
    if (/^release not found\s*$/im.test(view.stderr)) {
      console.log(`No Release for ${tag} yet: it will be published.`);
      output('release', 'missing');
      return;
    }
    stop(`Could not tell whether a Release for ${tag} exists, so nothing was published. gh said: ${view.stderr.trim() || `exit ${view.status}`}`);
  }
  const found = JSON.parse(view.stdout);
  if (found.tagName !== tag) stop(`Asked for the Release of ${tag}, got the one for ${found.tagName}.`);

  const names = readdirSync(RELEASE).filter((name) => name !== 'notes.md' && statSync(join(RELEASE, name)).isFile()).sort();
  const attached = new Set(found.assets.map((asset) => asset.name));
  const tmp = mkdtempSync(join(tmpdir(), 'uhp-release-state-'));
  let result;
  try {
    const fetchable = ['SHA256SUMS', ...SAME_EVERY_BUILD].filter((name) => attached.has(name));
    if (!found.isDraft && fetchable.length) {
      execFileSync('gh', ['release', 'download', tag, '--dir', tmp, ...fetchable.flatMap((name) => ['--pattern', name])], { stdio: ['ignore', 'inherit', 'inherit'] });
    }
    const got = (name) => existsSync(join(tmp, name));
    result = compareRelease(
      { names, sums: parseSums(readFileSync(join(RELEASE, 'SHA256SUMS'), 'utf8')) },
      {
        isDraft: found.isDraft,
        assets: found.assets,
        sums: got('SHA256SUMS') ? parseSums(readFileSync(join(tmp, 'SHA256SUMS'), 'utf8')) : null,
        hashes: new Map(SAME_EVERY_BUILD.filter(got).map((name) => [name, sha256(readFileSync(join(tmp, name)))])),
      },
    );
  } catch (error) {
    stop(`Could not compare the existing Release for ${tag} with this build: ${error.message}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  for (const note of result.notes) console.log(note);
  if (result.problems.length) stop(`The Release for ${tag} already exists and is not the one this build would publish, so the run stops and the Release is left untouched. ${result.problems.join(' ')}`);
  notice(`The Release for ${tag} already exists and matches this build. It is left as it is; the run continues with the steps after it.`);
  output('release', 'present');
}

/** The files of an npm tarball as a Map of name to SHA-256, with package.json hashed as data. */
function tarballFiles(tarball, into) {
  mkdirSync(into, { recursive: true });
  execFileSync('tar', ['-xzf', tarball, '-C', into]);
  const files = new Map();
  (function walk(dir, prefix) {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path, `${prefix}${name}/`);
      else if (`${prefix}${name}` === 'package.json') files.set('package.json', sha256(JSON.stringify(JSON.parse(readFileSync(path, 'utf8')))));
      else files.set(`${prefix}${name}`, sha256(readFileSync(path)));
    }
  })(join(into, 'package'), '');
  return files;
}

async function fetchOk(url, accept) {
  const response = await fetch(url, { headers: { accept, 'user-agent': 'release-check' }, signal: AbortSignal.timeout(60_000) });
  return response;
}

async function npmState() {
  needRelease();
  const { name, version } = JSON.parse(readFileSync(join(RELEASE, 'npm', 'package.json'), 'utf8'));
  let state;
  let body = null;
  try {
    const response = await fetchOk(`${REGISTRY}/${name}`, 'application/json');
    if (response.status === 200) body = await response.json();
    state = npmVersionState({ status: response.status, body }, name, version);
  } catch (error) {
    stop(`Could not tell whether ${name}@${version} is already on npm, so nothing was staged. ${error.message}`);
  }
  if (state === 'absent') {
    console.log(`${name}@${version} is not public on npm: it will be staged.`);
    output('npm', 'absent');
    return;
  }

  // Already public. It can no longer be changed, so the only question is whether it is this build.
  const tmp = mkdtempSync(join(tmpdir(), 'uhp-release-state-'));
  let differences;
  try {
    const { tarball, integrity } = body.versions[version].dist ?? {};
    if (typeof tarball !== 'string' || !tarball.startsWith(`${REGISTRY}/`)) throw new Error(`the registry gives no tarball address for ${version}`);
    const response = await fetchOk(tarball, 'application/octet-stream');
    if (!response.ok) throw new Error(`downloading the published tarball answered HTTP ${response.status}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const [algorithm, expected] = String(integrity ?? '').split('-');
    if (algorithm !== 'sha512' || createHash('sha512').update(bytes).digest('base64') !== expected) throw new Error('the published tarball does not match the integrity the registry records for it');
    writeFileSync(join(tmp, 'published.tgz'), bytes);
    const packed = JSON.parse(execFileSync(npm, ['pack', join(RELEASE, 'npm'), '--pack-destination', tmp, '--json', '--ignore-scripts'], { encoding: 'utf8' }))[0];
    differences = comparePackage(tarballFiles(join(tmp, packed.filename), join(tmp, 'built')), tarballFiles(join(tmp, 'published.tgz'), join(tmp, 'published')));
  } catch (error) {
    stop(`${name}@${version} is already public on npm, but it could not be compared with this build: ${error.message}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  if (differences.length) {
    stop(`${name}@${version} is already public on npm and is not what this build made: ${differences.join(' ')} A published version cannot be changed; fix it with a new patch version.`);
  }
  notice(`${name}@${version} is already public on npm with the same files as this build. Nothing to stage.`);
  output('npm', 'published');
}

function stageFailed(logFile) {
  const { name, version } = JSON.parse(readFileSync(join(RELEASE, 'npm', 'package.json'), 'utf8'));
  const log = logFile && existsSync(logFile) ? readFileSync(logFile, 'utf8') : '';
  stop(explainStageFailure(log, { name, version }));
}

const [command, argument] = process.argv.slice(2);
if (command === 'github') github();
else if (command === 'npm') await npmState();
else if (command === 'stage-failed') stageFailed(argument);
else {
  console.error('Usage: node scripts/release-state.mjs github | npm | stage-failed <log file>');
  process.exit(1);
}
