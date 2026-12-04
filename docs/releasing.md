# Releasing a version

A version names the software and the source snapshot it is built on (see
[CHANGELOG.md](../CHANGELOG.md)). Releases are listed on the repository's
[Releases page](https://github.com/Malcom-IO/oregon-uhp-explainer/releases), and the
calculator library is also published to npm as
[`oregon-uhp-explainer`](https://www.npmjs.com/package/oregon-uhp-explainer). Each
release has:

- `oregon-uhp.js`, `oregon-uhp.css` and `oregon-uhp.d.ts`: the calculator as a module
  (the npm package also carries `explainer.js`, `explainer.css` and `explainer.d.ts`,
  the explainer page for other sites, and `households.js` and `households.d.ts`, its
  example households as data);
- the explainer as a PDF;
- the whole site as a ZIP, built with relative paths so it works at any address;
- `SHA256SUMS`, a checksum for each file.

## Steps

1. Pick the number. A change of source snapshot (new Board documents, new numbers) is
   a minor version before 1.0 (0.1.0 to 0.2.0); a fix that changes no figure is a
   patch (0.1.0 to 0.1.1). A new feature on the same snapshot, or a change a site that
   embeds the calculator will notice, is a minor version (1.0.1 to 1.1.0).
   Before a change of snapshot, `npm run sources:verify` downloads every document
   `SOURCES.md` records with a size and a SHA-256 and reports, apart, the ones that
   changed and the ones that can no longer be fetched. It uses the network, so it is
   not part of `npm test`.
2. Set it in `package.json`, in `package-lock.json` (two places near the top: the
   file's own `version` and the one under `packages[""]`; `npm install
   --package-lock-only` writes both), in `CITATION.cff` (`version` and `date-released`)
   and in the README's citation line, and add a `## <version> · <snapshot>` entry at the
   top of `CHANGELOG.md`. `npm test` fails until they all agree.
3. Check the files locally:

   ```sh
   BASE_PATH=./ npm run build
   PUBLIC_URL=https://malcom-io.github.io/oregon-uhp-explainer npm run pdf
   BASE_PATH=./ npm run site:check
   npm run release:assets
   npm run release:check
   ```

   `release/` then holds exactly what the release will publish, with `notes.md`, the
   text of the release notes. `site:check` reads the built pages: every generated table
   and chart is in place, and every local link, script, stylesheet and image is a file
   in `dist/`. `release:check` tries the files the way someone would receive them: it
   unpacks the site ZIP into a nested folder and checks its links there, then installs
   the npm package into an empty project and imports all three entry points and resolves
   both stylesheets. Neither publishes anything, and the workflow runs both before it
   publishes.
4. Optionally, run the Release workflow by hand from the Actions tab on `main`. It
   builds the same files on GitHub and keeps them as a download, without publishing.
5. Merge to `main`, then tag and push: `git tag v<version> && git push origin v<version>`.
   The Release workflow builds the files again from the tag, runs the same checks, and
   publishes the release. It refuses a tag that does not match the version in the files.

The same workflow stages `release/npm/` on npm, with a provenance statement, when the
repository variable `NPM_PUBLISH` is `true` and the package's trusted publisher on
npmjs.com is set to this repository's `release.yml`. No npm token is stored. A staged
version is not public: approve it on the package's page on npmjs.com, or with
`npm stage list oregon-uhp-explainer` and `npm stage approve <id>`, which ask for
two-factor authentication. Until then `npm install` keeps getting the previous version.
npm first runs an automated review of the staged version, shown as "Validating" on the
package's Versions tab; approve it once it shows "Staged".

A trusted publisher must be used within its validation window, about two days after it
is created ("Pending validation" on the package's Settings page). One that is never used
expires, and the staging step then fails with `E401`, "your authentication token seems
to be invalid". Delete the expired one and add it again: GitHub Actions, organization
`Malcom-IO`, repository `oregon-uhp-explainer`, workflow `release.yml`, no environment,
and neither "Allow npm publish" nor "Allow npm dist-tag", so the workflow can only stage.

## If a release fails partway

The workflow builds and checks everything, then publishes the GitHub Release, then
stages the npm package. If it fails at any point, nothing public needs to be deleted:

1. Fix the cause.
2. Re-run the failed job from the run's page on the Actions tab, or with
   `gh run rerun <run-id> --failed`.
3. Approve the staged version on npmjs.com.

The second run builds from the same tag and does only what is still to do:

- **No Release yet:** it publishes one, as a first run would.
- **The Release is already there:** it is left exactly as it is. The run checks that it
  carries the same file names as the new build, and that `oregon-uhp.js`,
  `oregon-uhp.css` and `oregon-uhp.d.ts` have the same SHA-256 in the Release's
  `SHA256SUMS`, in the files downloaded from the Release, and in the new build. The PDF
  and the site ZIP differ byte for byte from one build to the next, so they are compared
  by name only; the published ones and the published `SHA256SUMS` stand, and the run's
  log says so. Then the run goes on to npm.
- **The version is already public on npm:** nothing is staged. The run downloads the
  published package and checks that it holds the same files as the new build.
- **The version is not on npm:** it is staged, as in a first run.

The second run stops, changing nothing, when it cannot be sure. The message is the
red annotation at the top of the run's page:

- *The Release is a draft.* The first run stopped while it was uploading files, so the
  Release was never public. Delete the draft, not the tag
  (`gh release delete v<version> --yes`), and re-run the job.
- *The Release lacks a file, or its library files differ from this build.* Someone
  changed the Release or the tag. Neither is repaired automatically: publish a new
  patch version.
- *The version on npm differs from this build.* A published version cannot be changed:
  publish a new patch version.
- *GitHub or npm gave no clear answer* (a network error, an unexpected status). Re-run
  the job.
- *Staging failed and npm says the version already exists.* It was most likely staged
  by the first run and is waiting for approval. A workflow's identity may stage a
  version but may not list staged ones, so the run cannot confirm that itself. Run
  `npm stage list oregon-uhp-explainer`: if the version is listed, nothing is missing
  and nothing needs re-running; approve it. This happens when a job is run again
  after its staging step had already succeeded.
- *Staging failed with `E401`.* The trusted publisher has expired or does not name this
  workflow; see above. Add it again and re-run the job. The Release is already
  published and is left as it is.

A release cannot be quietly changed afterward, on GitHub or on npm: fix a mistake with a
new patch version.
