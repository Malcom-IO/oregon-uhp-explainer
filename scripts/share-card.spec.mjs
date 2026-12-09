import { readFileSync } from 'node:fs';
import { SHARE_CARD, SHARE_CARD_ALT, pageSummary, withShareTags } from '../src/site/share.ts';
import { cardText, pngSize } from './make-share-card.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const PAGES = { '': 'index.html', 'calculator/': 'calculator/index.html', 'compare/': 'compare/index.html' };
const SITE = 'https://example.org/uhp';

/** The content of a tag in a page, by its property or name. */
const tag = (html, key) =>
  html.match(new RegExp(`<meta (?:property|name)="${key.replace(/[.:]/g, '\\$&')}" content="([^"]*)">`))?.[1];

describe('the link-preview tags', () => {
  it.each(Object.entries(PAGES))('give the page at "%s" its own title, text and address, and the card', (path, file) => {
    const source = read(file);
    const html = withShareTags(source, `${SITE}/`, path);
    const { title, description } = pageSummary(source);
    expect(tag(html, 'og:title')).toBe(title);
    expect(tag(html, 'og:description')).toBeTruthy();
    expect(description).toBeTruthy();
    expect(tag(html, 'og:url')).toBe(`${SITE}/${path}`);
    expect(tag(html, 'og:image')).toBe(`${SITE}/share-card.png`);
    expect(tag(html, 'twitter:image')).toBe(`${SITE}/share-card.png`);
    expect(tag(html, 'twitter:card')).toBe('summary_large_image');
    expect(tag(html, 'og:image:width')).toBe('1200');
    expect(tag(html, 'og:image:height')).toBe('630');
    expect(tag(html, 'og:image:type')).toBe('image/png');
    // The tags go in the head, once.
    expect(html.indexOf('og:image"')).toBeLessThan(html.indexOf('</head>'));
    expect(html.match(/og:url/g)).toHaveLength(1);
  });

  it('escape what they quote', () => {
    const html = withShareTags('<head><title>A "B" &amp; C</title><meta name="description" content="x &lt; y"></head>', SITE, '');
    expect(tag(html, 'og:title')).toBe('A &quot;B&quot; &amp; C');
    expect(tag(html, 'og:description')).toBe('x &lt; y');
  });

  it('keep a "$" in a title or description as written', () => {
    const html = withShareTags('<head><title>$14 $& $1</title><meta name="description" content="$3,800"></head>', SITE, '');
    expect(tag(html, 'og:title')).toBe('$14 $&amp; $1');
    expect(tag(html, 'og:description')).toBe('$3,800');
    expect(html.match(/<\/head>/g)).toHaveLength(1);
  });

  it('refuse an address that is not a full http(s) one', () => {
    expect(() => withShareTags('<head><title>T</title><meta name="description" content="D"></head>', 'example.org/uhp', '')).toThrow(/PUBLIC_URL/);
  });

  it('refuse a page with no description, so none ships a bare preview', () => {
    expect(() => withShareTags('<head><title>T</title></head>', SITE, 'x/')).toThrow(/description/);
  });
});

describe('the share card', () => {
  const explainer = read('index.html');
  const lower = (s) => s.toLowerCase();

  it('is a 1200 by 630 PNG in public/', () => {
    const png = readFileSync(new URL('../public/share-card.png', import.meta.url));
    expect(pngSize(png)).toEqual({ width: SHARE_CARD.width, height: SHARE_CARD.height });
  });

  it('was made from the text it should show (else run "npm run share-card" and commit the picture)', () => {
    expect(JSON.parse(read('src/site/share-card.made-from.json'))).toEqual(cardText());
  });

  it('says what the explainer says', () => {
    const eyebrow = explainer.match(/<p class="xp-eyebrow">([^<]*)<\/p>/)?.[1]?.replace(/&middot;/g, '·');
    expect(SHARE_CARD.kicker).toBe(eyebrow);
    const h1 = explainer.match(/<h1>([^<]*)<\/h1>/)?.[1];
    expect(`${SHARE_CARD.title} (unofficial)`).toBe(h1);
    // The three rows and the alt text follow the page's own description.
    const description = lower(pageSummary(explainer).description ?? '');
    for (const phrase of ['what it would cover', 'would pay', 'what is still undecided']) expect(description).toContain(phrase);
    for (const row of SHARE_CARD.rows) expect(lower(SHARE_CARD_ALT)).toContain(lower(row));
  });
});
