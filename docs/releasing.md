# Releasing a version

A version names the software and the source snapshot it is built on (see
[CHANGELOG.md](../CHANGELOG.md)). Releases are listed on the repository's
[Releases page](https://github.com/Malcom-IO/oregon-uhp-explainer/releases), and the
calculator library is also published to npm as
[`oregon-uhp-explainer`](https://www.npmjs.com/package/oregon-uhp-explainer). Each
release has:

- `oregon-uhp.js`, `oregon-uhp.css` and `oregon-uhp.d.ts`: the calculator as a module
  (the npm package also carries `explainer.js`, `explainer.css` and `explainer.d.ts`,
  the explainer page for other sites);
- the explainer as a PDF;
- the whole site as a ZIP, built with relative paths so it works at any address;
- `SHA256SUMS`, a checksum for each file.

## Steps

1. Pick the number. A change of source snapshot (new Board documents, new numbers) is
   a minor version before 1.0 (0.1.0 to 0.2.0); a fix that changes no figure is a
   patch (0.1.0 to 0.1.1).
2. Set it in `package.json` and in `CITATION.cff` (`version` and `date-released`), and
   add a `## <version> · <snapshot>` entry at the top of `CHANGELOG.md`.
   `npm test` fails until the three agree.
3. Check the files locally:

   ```sh
   BASE_PATH=./ npm run build
   PUBLIC_URL=https://malcom-io.github.io/oregon-uhp-explainer npm run pdf
   npm run release:assets
   ```

   `release/` then holds exactly what the release will publish, with `notes.md`, the
   text of the release notes.
4. Optionally, run the Release workflow by hand from the Actions tab on `main`. It
   builds the same files on GitHub and keeps them as a download, without publishing.
5. Merge to `main`, then tag and push: `git tag v<version> && git push origin v<version>`.
   The Release workflow builds the files again from the tag and publishes the release.
   It refuses a tag that does not match the version in the files.

The same workflow stages `release/npm/` on npm, with a provenance statement, when the
repository variable `NPM_PUBLISH` is `true` and the package's trusted publisher on
npmjs.com is set to this repository's `release.yml`. No npm token is stored. A staged
version is not public: approve it on the package's page on npmjs.com, or with
`npm stage list oregon-uhp-explainer` and `npm stage approve <id>`, which ask for
two-factor authentication. Until then `npm install` keeps getting the previous version.

A release cannot be quietly changed afterward, on GitHub or on npm: fix a mistake with a
new patch version.
