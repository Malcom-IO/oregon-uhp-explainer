/**
 * The explainer page as a piece of HTML another site can place in its own page.
 *
 * `pageElement` takes the built page (index.html with its tables and charts
 * rendered) and returns its one `.uhp-page` element. `explainerHtml` adapts
 * that element for a host: it can leave out the top bar and the skip link,
 * point in-page links at the host's own address, and set the starting theme.
 * Both are plain string functions, so a host can run them while it builds or
 * prerenders its page, and a reader without scripts gets the whole text.
 */

import { SITE_URL, SNAPSHOT, isReleaseRef, releasePdfUrl } from '../edition';

// Where the project's own site is published, and the Board documents the page's
// numbers come from. Both are kept in src/edition.ts.
export { SITE_URL, SNAPSHOT };

/** The file name of the explainer's PDF on the project's site. */
const PDF_FILE = 'oregon-uhp-explainer.pdf';

/** What `pageElement` needs to know about the build it is cutting the page from. */
export interface PageElementOptions {
  /** The package version, such as "1.0.0". */
  version?: string;
  /** The branch or tag the build's links to project files use (src/edition.ts, `sourceRef`). */
  ref?: string;
}

/**
 * A sentence for the foot of the page a host places. The project's site always
 * shows the current version, which can be newer than the version a host has
 * installed, so the page says which of its links lead there.
 */
export function currentVersionNote(version: string | undefined): string {
  const mine = version === undefined ? `this page (${SNAPSHOT})` : `this page (version ${version}, ${SNAPSHOT})`;
  return (
    `<p class="xp-current-note" data-uhp-current-note>The calculator page, the comparison page and the embedding demo ` +
    `linked from this page are on the project's own site, which shows the project's current version. ` +
    `It may be newer than ${mine}.</p>`
  );
}

export interface ExplainerHtmlOptions {
  /** Set false to leave out the bar that stays at the top (title, "Check this page", light and dark button). */
  bar?: boolean;
  /** Set false to leave out the "Skip to the short version" link, for a host with its own. */
  skipLink?: boolean;
  /**
   * The address of the host page, put before every in-page link ("#sources"
   * becomes "/health-plan#sources"). Needed where the host document has a
   * `<base>` element, which would otherwise send those links elsewhere.
   */
  anchorBase?: string;
  /** The look the page starts in: `light` (the default), `dark`, or `auto` to follow the reader's device. */
  theme?: 'auto' | 'light' | 'dark';
}

const PARTS = ['bar', 'skip-link'] as const;
type Part = (typeof PARTS)[number];

function part(name: Part): RegExp {
  return new RegExp(`[ \\t]*<!-- uhp-part:${name} -->[\\s\\S]*?<!-- /uhp-part:${name} -->\\n?`);
}

function attribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

/**
 * The `.uhp-page` element of the built page: everything in its body except
 * scripts, with relative links made into full addresses on the project's site.
 * Comments are dropped, except the ones that mark a removable part.
 *
 * The project's site shows the current version, so a host that stays on an
 * older version would otherwise send its readers to newer pages without saying
 * so. Two things keep a placed page honest about that. When the build is a
 * release (`ref` is a release tag), the PDF link leads to that release's own
 * PDF. And the page's footer says that the calculator page, the comparison
 * page and the demo it links to are the project's current ones.
 */
export function pageElement(builtPage: string, options: PageElementOptions = {}): string {
  const body = /<body[^>]*>([\s\S]*)<\/body>/.exec(builtPage)?.[1];
  if (body === undefined) throw new Error('The page has no body.');
  const cut = body
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<!--(?! \/?uhp-part:)[\s\S]*?-->/g, '')
    .replace(/(\s)href="(?![a-z][a-z0-9+.-]*:|#|\/)([^"]*)"/gi, (_link, space: string, path: string) => {
      const pinned = path === PDF_FILE && options.version !== undefined && options.ref !== undefined && isReleaseRef(options.ref);
      return `${space}href="${pinned ? releasePdfUrl(options.version!) : SITE_URL + path}"`;
    })
    .replace(/^[ \t]*\n/gm, '')
    .trim();
  if (!/^<div class="uhp-page"[^>]*>[\s\S]*<\/div>$/.test(cut)) {
    throw new Error('The page body is not one element with the class "uhp-page".');
  }
  for (const name of PARTS) {
    if (cut.split(`<!-- uhp-part:${name} -->`).length !== 2 || cut.split(`<!-- /uhp-part:${name} -->`).length !== 2) {
      throw new Error(`The page must mark the part "${name}" exactly once.`);
    }
  }
  // The note goes at the end of the footer's own block, after its last paragraph.
  const element = cut.replace(/(<footer class="xp-footer">[\s\S]*?)(\n?[ \t]*<\/div>\s*<\/footer>)/, (_footer, start: string, end: string) =>
    `${start}\n          ${currentVersionNote(options.version)}${end}`);
  if (!element.includes('data-uhp-current-note')) throw new Error('The page has no footer to hold the note about the current version.');
  return element;
}

/** The page element, adapted for a host. Without options it is the page as the project's site shows it. */
export function explainerHtml(element: string, options: ExplainerHtmlOptions = {}): string {
  let html = element;
  if (options.bar === false) html = html.replace(part('bar'), '');
  if (options.skipLink === false) html = html.replace(part('skip-link'), '');
  html = html.replace(/[ \t]*<!-- \/?uhp-part:[a-z-]+ -->\n?/g, '');
  if (options.anchorBase !== undefined) {
    const base = attribute(options.anchorBase);
    // A function, so a "$" in the address is kept as written.
    html = html.replace(/(\s)href="#/g, (_link, space: string) => `${space}href="${base}#`);
  }
  // Any other value, from a caller without types, leaves the page as it is.
  if (options.theme === 'auto' || options.theme === 'light' || options.theme === 'dark') {
    const theme = options.theme === 'auto' ? '' : ` data-uhp-theme="${options.theme}"`;
    html = html.replace(/^<div class="uhp-page"(?: data-uhp-theme="[a-z]*")?/, () => `<div class="uhp-page"${theme}`);
  }
  return html;
}
