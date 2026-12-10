/**
 * The explainer page for another site: the npm package's
 * `oregon-uhp-explainer/explainer` import. The page's HTML is rendered when
 * the package is built (vite.explainer.config.ts), with every table, chart and
 * figure filled in, so this module holds it as text and computes nothing.
 * Styles are in `oregon-uhp-explainer/explainer.css`; the calculators inside
 * the page also need `oregon-uhp-explainer/oregon-uhp.css`.
 */
import builtPage from 'virtual:uhp-explainer-page';
import { version as packageVersion } from '../../package.json';
import { enhancePage } from './enhance';
import type { Enhanced, EnhanceOptions } from './enhance';
import { explainerHtml as adapt, SITE_URL, SNAPSHOT } from './fragment';
import type { ExplainerHtmlOptions } from './fragment';
import './site.css';

export type { ExplainerHtmlOptions };
export type { WidgetTheme } from '../widget/index';
/** What `enhanceExplainer` takes: the look to start in, and whether the household calculator opens on its guided questions. */
export type EnhanceExplainerOptions = Pick<EnhanceOptions, 'theme' | 'guided'>;
export type EnhancedExplainer = Enhanced;

/** The version of the package this page came from. */
export const version: string = packageVersion;
/** The Board documents the page's numbers come from. */
export const snapshot: string = SNAPSHOT;
/** The project's own copy of the page. */
export const siteUrl: string = SITE_URL;

/**
 * The explainer as one `<div class="uhp-page">` element, in HTML. Place it in
 * the page as it is built or prerendered, so it reads complete without scripts.
 */
export function explainerHtml(options: ExplainerHtmlOptions = {}): string {
  return adapt(builtPage, options);
}

/**
 * Adds what scripts add to a placed page: the two calculators, the picker over
 * the Board's examples, and sections opened for printing. Changes nothing
 * outside `page`. Call `destroy` when the host removes the page; it puts the
 * element back as it was placed. Enhancing an element again undoes the first time.
 */
export function enhanceExplainer(page: HTMLElement, options: EnhanceExplainerOptions = {}): EnhancedExplainer {
  return enhancePage(page, { theme: options.theme, guided: options.guided, ownsDocument: false });
}
