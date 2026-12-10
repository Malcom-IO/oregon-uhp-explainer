/**
 * Types for dist/lib/explainer.js, the Oregon Universal Health Plan explainer
 * page (unofficial) for another site. Copied beside the module by the library
 * build as explainer.d.ts. src/site/explainer-types.spec.ts fails the typecheck
 * if this file and the code disagree. Code: MIT license. The page's text:
 * CC BY 4.0; see LICENSE-CONTENT.md.
 */

export type WidgetTheme = 'auto' | 'light' | 'dark';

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
  theme?: WidgetTheme;
}

export interface EnhanceExplainerOptions {
  /**
   * The look to start in: `light`, `dark`, or `auto` to follow the reader's device.
   * Left out, the page keeps the look its element names (`data-uhp-theme`), and
   * follows the device if it names none.
   */
  theme?: WidgetTheme;
  /**
   * `false` opens the household calculator as the full form on the Board's example household,
   * without the guided questions first. Left out, it opens on the questions.
   */
  guided?: boolean;
}

export interface EnhancedExplainer {
  /** Puts the page and both calculators in a look, for a host with its own light and dark control. */
  setTheme(theme: WidgetTheme): void;
  /** Removes the calculators and everything else scripts added, and stops listening. */
  destroy(): void;
}

/** The version of the package this page came from. */
export const version: string;
/** The Board documents the page's numbers come from. */
export const snapshot: string;
/** The project's own copy of the page. */
export const siteUrl: string;

/**
 * The explainer as one `<div class="uhp-page">` element, in HTML. Place it in
 * the page as it is built or prerendered, so it reads complete without scripts.
 */
export function explainerHtml(options?: ExplainerHtmlOptions): string;

/**
 * Adds what scripts add to a placed page: the two calculators, the picker over
 * the Board's examples, and sections opened for printing. Changes nothing
 * outside `page`. Call `destroy` when the host removes the page; it puts the
 * element back as it was placed. Enhancing an element again undoes the first time.
 */
export function enhanceExplainer(page: HTMLElement, options?: EnhanceExplainerOptions): EnhancedExplainer;
