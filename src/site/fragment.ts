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

/** Where the project's own site is published; relative links in the page lead here. */
export const SITE_URL = 'https://malcom-io.github.io/oregon-uhp-explainer/';

/** The Board documents the page's numbers come from. src/site/version.spec.ts holds it to the changelog. */
export const SNAPSHOT = 'October 2026 drafts';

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
 */
export function pageElement(builtPage: string): string {
  const body = /<body[^>]*>([\s\S]*)<\/body>/.exec(builtPage)?.[1];
  if (body === undefined) throw new Error('The page has no body.');
  const element = body
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<!--(?! \/?uhp-part:)[\s\S]*?-->/g, '')
    .replace(/(\s)href="(?![a-z][a-z0-9+.-]*:|#|\/)([^"]*)"/gi, (_link, space: string, path: string) => `${space}href="${SITE_URL}${path}"`)
    .replace(/^[ \t]*\n/gm, '')
    .trim();
  if (!/^<div class="uhp-page"[^>]*>[\s\S]*<\/div>$/.test(element)) {
    throw new Error('The page body is not one element with the class "uhp-page".');
  }
  for (const name of PARTS) {
    if (element.split(`<!-- uhp-part:${name} -->`).length !== 2 || element.split(`<!-- /uhp-part:${name} -->`).length !== 2) {
      throw new Error(`The page must mark the part "${name}" exactly once.`);
    }
  }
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
