// Makes the share card, public/share-card.png: the 1200 by 630 picture a link
// preview shows when one of the site's pages is shared.
//
//   npm run share-card
//
// The card's text is SHARE_CARD in src/site/share.ts, and its footnote names the
// snapshot in src/edition.ts. Change those, run this, look at the picture and
// commit it with src/site/share-card.made-from.json, the text it was made
// from, which scripts/share-card.spec.mjs compares with the current text. The
// picture is committed rather than made in CI, so the card does not change
// with the fonts of whatever machine builds the site.
//
// Needs Chrome or Chromium: set CHROME_PATH, or have it in a usual place.
// Pass --html to write the card's HTML to a temporary folder instead, to work
// on its look in a browser.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SNAPSHOT } from '../src/edition.ts';
import { SHARE_CARD } from '../src/site/share.ts';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'public', SHARE_CARD.file);
/** The text the committed card was made from; share-card.spec.mjs fails when it no longer matches. */
const STAMP = join(ROOT, 'src', 'site', 'share-card.made-from.json');
const { width, height } = SHARE_CARD;

/** Every line the card shows, in order. */
export function cardText() {
  return [SHARE_CARD.kicker, SHARE_CARD.title, SHARE_CARD.tagline, SHARE_CARD.note(SNAPSHOT), ...SHARE_CARD.rows];
}

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The card as a page of exactly width by height, in the site's light colors. */
export function cardHtml() {
  const rows = SHARE_CARD.rows.map((row, i) => `<li><span>${i + 1}</span>${escape(row)}</li>`).join('\n    ');
  return `<!doctype html>
<html lang="en-US"><head><meta charset="utf-8"><style>
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${width}px; height: ${height}px; overflow: hidden; }
body {
  position: relative;
  background: radial-gradient(80% 90% at 100% 0%, #e9f0fa, transparent 65%), #fff;
  color: #1a1a1a;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.mono { font-family: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace; }
.left { position: absolute; left: 72px; top: 0; bottom: 0; width: 560px; display: flex; flex-direction: column; justify-content: center; }
.kicker { font-size: 19px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase; color: #1a5fb4; margin-bottom: 24px; display: flex; align-items: center; gap: 14px; }
.kicker::before { content: ""; width: 42px; height: 2px; background: currentColor; }
h1 { font-size: 60px; font-weight: 800; letter-spacing: -1.5px; line-height: 1.05; }
.tagline { font-size: 27px; color: #3a3a3a; margin-top: 24px; line-height: 1.3; }
.note { font-size: 18px; color: #555; margin-top: 28px; }
ol { list-style: none; position: absolute; right: 64px; top: 50%; transform: translateY(-50%); width: 450px; display: flex; flex-direction: column; gap: 18px; }
li { height: 104px; border-radius: 16px; border: 1.5px solid #d4d4d4; border-top: 4px solid #1a5fb4; background: #fff; box-shadow: 0 2px 10px rgba(0, 0, 0, .05); display: flex; align-items: center; padding: 0 26px; font-size: 26px; font-weight: 650; }
li span { font-family: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace; color: #1a5fb4; margin-right: 18px; }
</style></head><body>
  <div class="left">
    <p class="kicker mono">${escape(SHARE_CARD.kicker)}</p>
    <h1>${escape(SHARE_CARD.title)}</h1>
    <p class="tagline">${escape(SHARE_CARD.tagline)}</p>
    <p class="note mono">${escape(SHARE_CARD.note(SNAPSHOT))}</p>
  </div>
  <ol>
    ${rows}
  </ol>
</body></html>
`;
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  const found = candidates.find((p) => p && existsSync(p));
  if (!found) throw new Error('Chrome not found. Set CHROME_PATH to a Chrome or Chromium binary.');
  return found;
}

/** A PNG's width and height, from its header. */
export function pngSize(bytes) {
  if (bytes.toString('latin1', 1, 4) !== 'PNG' || bytes.toString('latin1', 12, 16) !== 'IHDR') throw new Error('not a PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (process.argv.includes('--html')) {
    const file = join(mkdtempSync(join(tmpdir(), 'uhp-share-card-')), 'card.html');
    writeFileSync(file, cardHtml());
    console.log(`Wrote ${file}. Open it in a browser at ${width} by ${height}.`);
  } else {
    const dir = mkdtempSync(join(tmpdir(), 'uhp-share-card-'));
    try {
      const page = join(dir, 'card.html');
      writeFileSync(page, cardHtml());
      const run = spawnSync(findChrome(), [
        '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
        `--user-data-dir=${join(dir, 'profile')}`, `--window-size=${width},${height}`,
        `--screenshot=${OUT}`, pathToFileURL(page).href,
      ], { encoding: 'utf8' });
      if (run.status !== 0) throw new Error(`Chrome failed:\n${run.stderr}`);
      const size = pngSize(readFileSync(OUT));
      if (size.width !== width || size.height !== height) {
        throw new Error(`the card came out ${size.width} by ${size.height}, not ${width} by ${height}`);
      }
      writeFileSync(STAMP, `${JSON.stringify(cardText(), null, 2)}\n`);
      console.log(`Wrote ${OUT} (${width} by ${height}). Look at it before committing.`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}
