import citation from '../../CITATION.cff?raw';
import changelog from '../../CHANGELOG.md?raw';
import page from '../../index.html?raw';
import comparePage from '../../compare/index.html?raw';
import demoPage from '../../public/demo/index.html?raw';
import lock from '../../package-lock.json';
import npmReadme from '../../npm/README.md?raw';
import readme from '../../README.md?raw';
import { version } from '../../package.json';
import {
  DEFAULT_REF, EARLIER_SNAPSHOTS, REPOSITORY_URL, SITE_URL, SNAPSHOT, fileUrl, isReleaseRef, pinFileLinks, releasePdfUrl,
  releaseRef, sourceRef,
} from '../edition';
import { copy } from '../widget/strings';
import { renderBlocks } from './blocks';
import { SNAPSHOT as PAGE_SNAPSHOT, pageElement } from './fragment';

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('the version', () => {
  it('is the same in package.json, package-lock.json, CITATION.cff and the top CHANGELOG entry', () => {
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(lock.version).toBe(version);
    expect(lock.packages[''].version).toBe(version);
    expect(citation).toMatch(new RegExp(`^version: "${escaped(version)}"$`, 'm'));
    expect(citation).toMatch(/^date-released: "\d{4}-\d{2}-\d{2}"$/m);
    expect(changelog.match(/^## (\S+) · /m)?.[1]).toBe(version);
    // The citation the README offers names the version too.
    expect(readme).toContain(`version ${version},`);
  });

  it('is shown beside the source snapshot on the page and in the calculator', () => {
    for (const html of [page, comparePage]) {
      expect(renderBlocks(html)).toContain(`Version ${version} &middot; Source snapshot &middot; ${SNAPSHOT}`);
    }
    // The open-source callout names the license and the version, and links the project and the embedding guide.
    const callout = renderBlocks(page).match(/<aside class="xp-oss xp-screen-only"[\s\S]*?<\/aside>/)?.[0] ?? '';
    expect(callout).toContain(`MIT license &middot; version ${version}</p>`);
    expect(callout).toContain('href="https://github.com/Malcom-IO/oregon-uhp-explainer" rel="noopener">View the project on GitHub</a>');
    expect(callout).toContain('href="https://github.com/Malcom-IO/oregon-uhp-explainer/blob/main/docs/reuse.md"');
    expect(callout).toContain('<a href="#sources">Sources</a>');
    // The page module for other sites names the same snapshot.
    expect(PAGE_SNAPSHOT).toBe(SNAPSHOT);
    expect(copy.snapshot).toBe(`Version ${version} · Source snapshot · ${SNAPSHOT}`);
    expect(copy.intro(5)).toContain(`Governance Board’s ${SNAPSHOT}.`);
    // The changelog names the same snapshot for this version.
    expect(changelog).toMatch(new RegExp(`^## ${escaped(version)} · ${escaped(SNAPSHOT)}$`, 'm'));
  });
});

describe('the source snapshot', () => {
  it('has one record, and nothing else types its name where a label is built', async () => {
    // The files that build a label import the record. A typed copy would drift.
    const sources = import.meta.glob(
      ['../**/*.ts', '../../vite*.config.ts', '!../**/*.spec.ts', '!../edition.ts', '!../model/**'],
      { query: '?raw', import: 'default', eager: true },
    ) as Record<string, string>;
    expect(Object.keys(sources).length).toBeGreaterThan(20);
    for (const [file, text] of Object.entries(sources)) {
      expect(text, `${file} types the snapshot's name; import SNAPSHOT from src/edition.ts`).not.toContain(SNAPSHOT);
      for (const earlier of new Set(Object.values(EARLIER_SNAPSHOTS))) {
        expect(text, `${file} still names the earlier snapshot "${earlier}"`).not.toContain(earlier);
      }
    }
  });

  it('is named by every page and by the texts that travel with a release', () => {
    for (const [name, text] of Object.entries({ page, comparePage, demoPage, readme, npmReadme, citation })) {
      expect(renderBlocks(text), `${name} does not name the snapshot`).toContain(SNAPSHOT);
    }
  });

  it('stays recorded for each earlier version, as the changelog names it', () => {
    for (const [earlier, snapshot] of Object.entries(EARLIER_SNAPSHOTS)) {
      expect(changelog).toMatch(new RegExp(`^## ${escaped(earlier)} · ${escaped(snapshot)}$`, 'm'));
    }
    // Every released version in the changelog is either this one or one of those.
    const released = [...changelog.matchAll(/^## (\d+\.\d+\.\d+) · (.+)$/gm)].map((match) => match[1]);
    expect(released).toEqual([version, ...Object.keys(EARLIER_SNAPSHOTS).reverse()]);
  });
});

describe("links to the project's own files", () => {
  const tag = releaseRef(version);

  it('use the default branch unless a build names a release tag', () => {
    expect(sourceRef(undefined)).toBe(DEFAULT_REF);
    expect(sourceRef('')).toBe(DEFAULT_REF);
    expect(sourceRef('main')).toBe('main');
    expect(sourceRef(tag)).toBe(tag);
    // Anything that is not a release tag is ignored, so a stray value cannot break every link.
    for (const stray of ['v1', 'latest', '1.0.0', 'v1.0.0/../x', 'feature/branch', 'v1.0.0 ']) {
      expect(isReleaseRef(stray), stray).toBe(false);
      expect(sourceRef(stray), stray).toBe(DEFAULT_REF);
    }
    expect(fileUrl('SOURCES.md')).toBe(`${REPOSITORY_URL}/blob/main/SOURCES.md`);
    expect(fileUrl('SOURCES.md', tag)).toBe(`${REPOSITORY_URL}/blob/${tag}/SOURCES.md`);
  });

  it('point at the release tag in a release build, on both pages', () => {
    for (const html of [page, comparePage]) {
      const live = renderBlocks(html);
      const released = renderBlocks(html, { sourceRef: tag });
      const files = (text: string) => [...text.matchAll(/href="(https:\/\/github\.com\/Malcom-IO\/oregon-uhp-explainer\/blob\/[^"]+)"/g)].map((m) => m[1]);
      expect(files(live).length).toBeGreaterThan(0);
      for (const href of files(live)) expect(href).toContain('/blob/main/');
      expect(files(released)).toEqual(files(live).map((href) => href.replace('/blob/main/', `/blob/${tag}/`)));
      // Nothing else on the page changes: issues, the repository and the Board's documents stay as they are.
      expect(released.split(`/blob/${tag}/`).join('/blob/main/')).toBe(live);
      expect(renderBlocks(html, { sourceRef: 'not-a-tag' })).toBe(live);
    }
    expect(pinFileLinks(`${REPOSITORY_URL}/issues/7 ${REPOSITORY_URL}/blob/main/LICENSE`, tag))
      .toBe(`${REPOSITORY_URL}/issues/7 ${REPOSITORY_URL}/blob/${tag}/LICENSE`);
  });

  it("lead from a released page to that release's own PDF, and say which links show the current version", () => {
    const built = renderBlocks(page, { sourceRef: tag });
    const released = pageElement(built, { version, ref: tag });
    const live = pageElement(renderBlocks(page), { version, ref: DEFAULT_REF });
    expect(releasePdfUrl(version)).toBe(`${REPOSITORY_URL}/releases/download/${tag}/oregon-uhp-explainer-${version}.pdf`);
    expect(released).toContain(`href="${releasePdfUrl(version)}"`);
    expect(released).not.toContain(`${SITE_URL}oregon-uhp-explainer.pdf`);
    // Built from the default branch, the page is the current version, so its PDF is the site's.
    expect(live).toContain(`href="${SITE_URL}oregon-uhp-explainer.pdf"`);
    for (const element of [released, live]) {
      const note = element.match(/<p class="xp-current-note"[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '';
      expect(note).toContain("the project's own site, which shows the project's current version");
      expect(note).toContain(`version ${version}, ${SNAPSHOT}`);
      // The note is inside the footer, once.
      expect(element.split('data-uhp-current-note').length).toBe(2);
      expect(element.indexOf('data-uhp-current-note')).toBeGreaterThan(element.indexOf('<footer class="xp-footer">'));
      expect(element.indexOf('data-uhp-current-note')).toBeLessThan(element.indexOf('</footer>'));
    }
    // The page on the project's own site does not carry the note: it is the current version.
    expect(built).not.toContain('data-uhp-current-note');
  });
});
