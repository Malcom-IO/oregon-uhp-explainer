/**
 * Link previews: the share card, and the Open Graph and Twitter tags that show
 * it when a page's address is pasted into a post, a message or an email.
 *
 * The card is one picture for all three pages, public/share-card.png, made by
 * scripts/make-share-card.mjs from SHARE_CARD below. Change the text here,
 * run `npm run share-card`, and commit the new picture.
 *
 * The tags need the site's full address, so the build writes them only when
 * PUBLIC_URL is set (the Pages workflow sets it; a fork gets its own address).
 * Each page's own <title> and description are its preview's title and text.
 *
 * No imports, so the build configuration and the scripts can read it too.
 */

/** What the card says. Every line is checked against the page in scripts/share-card.spec.mjs. */
export const SHARE_CARD = Object.freeze({
  file: 'share-card.png',
  width: 1200,
  height: 630,
  kicker: 'Oregon · plain-language explainer',
  title: "Oregon's proposed Universal Health Plan, explained",
  tagline: 'Unofficial, with sources, and a calculator for your household.',
  rows: Object.freeze(['What it would cover', 'What you would pay', 'What is still undecided']),
  /** The line under the tagline; the snapshot comes from src/edition.ts. */
  note: (snapshot: string) => `Based on the board's ${snapshot}`,
});

/** The card's text for readers who cannot see it. */
export const SHARE_CARD_ALT =
  "Oregon's proposed Universal Health Plan, explained: an unofficial guide to what it would cover, what you would pay and what is still undecided.";

const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Undoes the few entities the pages use in a title or description, so they are escaped once. */
const unescape = (text: string) =>
  text.replace(/&middot;/g, '·').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** A page's <title> and meta description, as written in its HTML. */
export function pageSummary(html: string): { title?: string; description?: string } {
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1]?.trim();
  const description = html.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1]?.trim();
  return { title: title && unescape(title), description: description && unescape(description) };
}

/**
 * Writes the link-preview tags into a page's <head>, just before </head>.
 * `publicUrl` is where the site is published (no trailing slash is needed);
 * `pagePath` is the page's folder under it: '' for the explainer, 'calculator/'.
 * Throws when the page has no title or description, so no page ships a bare preview.
 */
export function withShareTags(html: string, publicUrl: string, pagePath: string): string {
  const { title, description } = pageSummary(html);
  if (!title || !description) throw new Error(`the page at "${pagePath || '/'}" needs a <title> and a meta description for its link preview`);
  if (!/^https?:\/\/[^/\s]+/.test(publicUrl)) throw new Error(`PUBLIC_URL must be a full http(s) address, got "${publicUrl}"`);
  const site = `${publicUrl.replace(/\/+$/, '')}/`;
  const image = `${site}${SHARE_CARD.file}`;
  const tags = [
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', "Oregon's proposed Universal Health Plan, explained (unofficial)"],
    ['property', 'og:title', title],
    ['property', 'og:description', description],
    ['property', 'og:url', `${site}${pagePath}`],
    ['property', 'og:image', image],
    ['property', 'og:image:width', String(SHARE_CARD.width)],
    ['property', 'og:image:height', String(SHARE_CARD.height)],
    ['property', 'og:image:type', 'image/png'],
    ['property', 'og:image:alt', SHARE_CARD_ALT],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:image', image],
    ['name', 'twitter:image:alt', SHARE_CARD_ALT],
  ].map(([attr, key, value]) => `    <meta ${attr}="${key}" content="${escape(value!)}">`);
  if (!/<\/head>/.test(html)) throw new Error(`the page at "${pagePath || '/'}" has no </head>`);
  const block = `\n    <!-- Link previews (src/site/share.ts). -->\n${tags.join('\n')}`;
  // A function, so a "$" in a title or description is not read as a replacement pattern.
  return html.replace(/(\s*)<\/head>/, (_match, space: string) => `${block}${space}</head>`);
}
