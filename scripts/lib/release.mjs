// The decisions of the release checks, as pure functions: what a package.json
// promises to export, whether a GitHub Release that already exists is the one
// this build would publish, and whether a version is already on npm.
// scripts/release-check.mjs and scripts/release-state.mjs do the reading,
// unpacking and downloading around them; scripts/release.spec.mjs tests them.

// ------------------------------------------------------------ the package

/** Every file a package.json's main, module, types and exports point at: `[{ from, target }]`. */
export function exportTargets(pkg) {
  const targets = [];
  for (const field of ['main', 'module', 'types']) {
    if (typeof pkg[field] === 'string') targets.push({ from: field, target: pkg[field] });
  }
  (function walk(value, from) {
    if (typeof value === 'string') targets.push({ from, target: value });
    else if (Array.isArray(value)) value.forEach((item) => walk(item, from));
    else if (value && typeof value === 'object') {
      for (const [key, inner] of Object.entries(value)) walk(inner, key.startsWith('.') ? `exports["${key}"]` : `${from}.${key}`);
    }
  })(pkg.exports, 'exports');
  return targets;
}

/**
 * Problems in a package folder, as sentences: a dependency (the package is
 * meant to have none, and the check installs it without the network), an
 * export whose file is missing, or a file listed in "files" that is not there.
 * `has(path)` says whether a file is in the folder.
 */
export function checkPackage(pkg, has) {
  const problems = [];
  for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies', 'bundleDependencies', 'bundledDependencies']) {
    const names = Array.isArray(pkg[field]) ? pkg[field] : Object.keys(pkg[field] ?? {});
    if (names.length) problems.push(`package.json has ${field} (${names.join(', ')}); the package is published with none.`);
  }
  if (pkg.private) problems.push('package.json is marked private, so npm would refuse it.');
  const clean = (target) => target.replace(/^\.\//, '');
  for (const { from, target } of exportTargets(pkg)) {
    if (!target.startsWith('./')) problems.push(`${from} is "${target}"; a target must start with "./".`);
    else if (target.includes('*')) problems.push(`${from} is the pattern "${target}", which this check does not follow.`);
    else if (!has(clean(target))) problems.push(`${from} points at ${target}, which is not in the package.`);
  }
  for (const file of pkg.files ?? []) {
    if (!/[*!]/.test(file) && !has(clean(file))) problems.push(`"files" lists ${file}, which is not in the package.`);
  }
  for (const required of ['.', './oregon-uhp.css', './explainer', './explainer.css', './households']) {
    if (!pkg.exports || !(required in pkg.exports)) problems.push(`exports has no "${required}" entry.`);
  }
  return problems;
}

// ----------------------------------------------------- the GitHub Release

/** A SHA256SUMS file as a Map of file name to hash. A line that is not "hash  name" is an error. */
export function parseSums(text) {
  const sums = new Map();
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const match = line.match(/^([0-9a-f]{64}) [ *](.+)$/);
    if (!match) throw new Error(`SHA256SUMS has a line that is not "hash  name": ${line}`);
    sums.set(match[2], match[1]);
  }
  return sums;
}

/** The library files: the same bytes every time they are built from one commit. */
export const SAME_EVERY_BUILD = ['oregon-uhp.js', 'oregon-uhp.css', 'oregon-uhp.d.ts'];

/**
 * Whether the Release already on GitHub for this tag is the one this build
 * would publish. Nothing here changes the Release; the answer only decides
 * whether the run may go on to the steps after it.
 *
 *   local.names       the files this build would attach (with SHA256SUMS)
 *   local.sums        this build's SHA256SUMS, parsed
 *   release.isDraft   true for a Release that was never made public
 *   release.assets    [{ name, digest }], digest "sha256:…" when GitHub gives one
 *   release.sums      the Release's own SHA256SUMS, parsed (null if it has none)
 *   release.hashes    Map of name to the SHA-256 of each library file as downloaded
 *
 * Returns `{ problems, notes }`. Any problem means the run must stop.
 */
export function compareRelease(local, release) {
  const problems = [];
  const notes = [];
  if (release.isDraft) {
    problems.push('The Release for this tag is a draft: an earlier run stopped while it was uploading files, so the Release was never public. Delete the draft (gh release delete <tag> --yes, which leaves the tag) and re-run this job.');
    return { problems, notes };
  }
  const attached = new Set(release.assets.map((asset) => asset.name));
  const missing = local.names.filter((name) => !attached.has(name));
  if (missing.length) problems.push(`The Release exists but lacks ${missing.join(', ')}. It is left as it is; see "If a release fails partway" in docs/releasing.md.`);
  const extra = [...attached].filter((name) => !local.names.includes(name));
  if (extra.length) notes.push(`The Release also carries ${extra.join(', ')}, which this build does not make. Left as it is.`);
  if (missing.includes('SHA256SUMS') || !release.sums) return { problems, notes };

  for (const name of local.names.filter((n) => n !== 'SHA256SUMS')) {
    const recorded = release.sums.get(name);
    if (!recorded) {
      problems.push(`The Release's SHA256SUMS has no line for ${name}.`);
      continue;
    }
    // GitHub's own digest of the file it serves, where it gives one, against the Release's SHA256SUMS.
    const digest = release.assets.find((asset) => asset.name === name)?.digest;
    if (typeof digest === 'string' && digest.startsWith('sha256:') && digest.slice(7) !== recorded) {
      problems.push(`${name} on the Release does not match the Release's own SHA256SUMS (GitHub reports ${digest.slice(7)}, SHA256SUMS says ${recorded}).`);
    }
    if (!SAME_EVERY_BUILD.includes(name)) continue;
    const built = local.sums.get(name);
    const downloaded = release.hashes.get(name);
    if (recorded !== built) problems.push(`${name}: the Release's SHA256SUMS says ${recorded}, this build made ${built}. The tag builds a different library than the one published.`);
    else if (downloaded !== built) problems.push(`${name}: the file downloaded from the Release hashes to ${downloaded ?? 'nothing (not downloaded)'}, this build made ${built}.`);
  }
  for (const name of release.sums.keys()) {
    if (!local.names.includes(name)) notes.push(`The Release's SHA256SUMS lists ${name}, which this build does not make.`);
  }
  const byName = local.names.filter((n) => n !== 'SHA256SUMS' && !SAME_EVERY_BUILD.includes(n));
  notes.push(`${SAME_EVERY_BUILD.join(', ')}: compared by SHA-256 with this build.`);
  notes.push(`${byName.join(', ')}: compared by name only. A PDF and a ZIP differ byte for byte from one build to the next, so the published ones stand and this build's copies are discarded.`);
  return { problems, notes };
}

// -------------------------------------------------------------------- npm

/**
 * Whether a version is public on npm, from the registry's answer for the package.
 * 'published' or 'absent'; anything unclear is an error, never a guess.
 */
export function npmVersionState({ status, body }, name, version) {
  if (status === 404) return 'absent';
  if (status !== 200) throw new Error(`The npm registry answered HTTP ${status} for ${name}; cannot tell whether ${version} is published.`);
  if (!body || body.name !== name || typeof body.versions !== 'object' || body.versions === null) {
    throw new Error(`The npm registry's answer for ${name} is not a package document; cannot tell whether ${version} is published.`);
  }
  return Object.hasOwn(body.versions, version) ? 'published' : 'absent';
}

/**
 * Differences between the package this build made and the one already
 * published, each a Map of file name to SHA-256 (package.json is compared as
 * data, by the caller passing the hash of its parsed, re-serialized form).
 */
export function comparePackage(built, published) {
  const problems = [];
  for (const [name, hash] of built) {
    if (!published.has(name)) problems.push(`${name} is in this build's package but not in the published one.`);
    else if (published.get(name) !== hash) problems.push(`${name} differs from the published one.`);
  }
  for (const name of published.keys()) {
    if (!built.has(name)) problems.push(`${name} is in the published package but not in this build's.`);
  }
  return problems;
}

/** What to tell the maintainer when "npm stage publish" fails, from what npm printed. */
export function explainStageFailure(log, { name, version }) {
  if (/\bE401\b/.test(log) || /authentication token seems to be invalid/i.test(log)) {
    return `npm refused this workflow's identity (E401). The package's trusted publisher has most likely expired or does not name this repository's release.yml: delete it and add it again as docs/releasing.md describes, then re-run this job. The GitHub Release is already published and will be left as it is.`;
  }
  if (/\bE409\b|\bEPUBLISHCONFLICT\b|cannot publish over|already (?:been )?(?:staged|published|exists?)|version already/i.test(log)) {
    return `npm says ${name}@${version} is already there, and it is not public, so it is most likely staged from an earlier run. This workflow's identity is not allowed to list staged versions, so it cannot confirm that. Run "npm stage list ${name}": if ${version} is listed, nothing is missing and there is nothing to re-run; approve it on npmjs.com. If it is not listed, the version number cannot be used again on npm: release a new patch version.`;
  }
  if (/\bE403\b/.test(log)) {
    return `npm refused to stage ${name}@${version} (E403). Check on npmjs.com that the trusted publisher names organization Malcom-IO, repository oregon-uhp-explainer and workflow release.yml, then re-run this job. The GitHub Release is already published and will be left as it is.`;
  }
  return `Staging ${name}@${version} on npm failed; npm's own message is above. Fix the cause and re-run this job: the GitHub Release is already published and will be left as it is.`;
}
