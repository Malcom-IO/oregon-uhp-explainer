/**
 * The edition: the one record of which Board documents this version's figures
 * come from, and of where the project's own files for a version are found.
 *
 * Every label that names the source snapshot reads `SNAPSHOT`: the pages, the
 * calculator, the module other sites import, the build banners and the tests
 * that hold the changelog and the citation to it. A change of source documents
 * changes this one line, and src/site/version.spec.ts fails until the version,
 * the changelog and the prose that names the documents agree with it.
 *
 * No imports, so the build configuration and the scripts can read it too.
 */

/** The set of Board documents the figures come from, as the pages name it. */
export const SNAPSHOT = 'December 2026 final report';

/** The snapshot each earlier version was built on. Kept so old versions stay labeled. */
export const EARLIER_SNAPSHOTS: Readonly<Record<string, string>> = Object.freeze({
  '0.1.0': 'October 2026 drafts',
  '0.2.0': 'October 2026 drafts',
  '0.3.0': 'October 2026 drafts',
  '1.0.0': 'December 2026 final report',
  '1.0.1': 'December 2026 final report',
  '1.1.0': 'December 2026 final report',
  '1.2.0': 'December 2026 final report',
  '1.2.1': 'December 2026 final report',
  '1.3.0': 'December 2026 final report',
  '1.4.0': 'December 2026 final report',
  '1.4.1': 'December 2026 final report',
});

/** The project's repository. */
export const REPOSITORY_URL = 'https://github.com/Malcom-IO/oregon-uhp-explainer';

/** Where the project's own site is published. It always shows the current version. */
export const SITE_URL = 'https://malcom-io.github.io/oregon-uhp-explainer/';

/** The branch the project's site is built from. Links to project files point here unless a build pins them. */
export const DEFAULT_REF = 'main';

/** The tag a released version's files are kept under. */
export function releaseRef(version: string): string {
  return `v${version}`;
}

/** True for the name of a release tag, such as "v1.0.0". */
export function isReleaseRef(ref: string): boolean {
  return /^v\d+\.\d+\.\d+$/.test(ref);
}

/**
 * The branch or tag a build's links to project files should use: `requested`
 * when it is a release tag or the default branch, and the default branch for
 * anything else, including nothing at all. A release build passes its own tag,
 * so the SOURCES.md and docs its pages link to are the ones that version was
 * built from, and stay so after the default branch moves on.
 */
export function sourceRef(requested: string | undefined): string {
  return requested !== undefined && (requested === DEFAULT_REF || isReleaseRef(requested)) ? requested : DEFAULT_REF;
}

/** The address of a project file as it stood at a branch or tag. */
export function fileUrl(path: string, ref: string = DEFAULT_REF): string {
  return `${REPOSITORY_URL}/blob/${ref}/${path}`;
}

/**
 * Points every link to a project file on the default branch at `ref` instead.
 * Links to anything else (issues, releases, the repository itself) are left alone.
 */
export function pinFileLinks(html: string, ref: string): string {
  if (ref === DEFAULT_REF) return html;
  return html.split(`${REPOSITORY_URL}/blob/${DEFAULT_REF}/`).join(`${REPOSITORY_URL}/blob/${ref}/`);
}

/** The PDF of the explainer that the release of `version` publishes. */
export function releasePdfUrl(version: string): string {
  return `${REPOSITORY_URL}/releases/download/${releaseRef(version)}/oregon-uhp-explainer-${version}.pdf`;
}
