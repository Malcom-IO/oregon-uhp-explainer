import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, runnerImport } from 'vite';
import { SNAPSHOT, pinFileLinks, sourceRef } from './src/edition.ts';
import { withShareTags } from './src/site/share.ts';

const license = readFileSync(new URL('./LICENSE', import.meta.url), 'utf8').trim();
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
const page = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The license as a comment that survives minifying, for a script a host copies on its own. */
export const banner =
  `/*!\n * Oregon Universal Health Plan calculator ${version} (unofficial), ${SNAPSHOT} snapshot\n * https://github.com/Malcom-IO/oregon-uhp-explainer\n *\n${license.split('\n').map(line => ` * ${line}`.trimEnd()).join('\n')}\n */`;

/** In a preview build (UHP_PREVIEW is the live site's address), the page with its "not final" banner, kept out of search. */
function asPreview(html: string): string {
  const live = (process.env['UHP_PREVIEW'] ?? '').trim();
  if (!live) return html;
  if (!/^https?:\/\/[^\s"<>]+$/.test(live)) throw new Error('UHP_PREVIEW must be the live site\'s http(s) address');
  const note =
    '<p role="note" style="margin:0;padding:.7em 1em;background:#7a4b00;color:#fff;font:600 1rem/1.4 system-ui,sans-serif;text-align:center">' +
    `Preview of changes that are not final. Amounts and wording may change. <a href="${live}" style="color:#fff">Go to the current site</a></p>`;
  return html
    .replace(/<\/head>/i, () => '<meta name="robots" content="noindex, nofollow">\n</head>')
    .replace(/<body[^>]*>/i, body => `${body}\n${note}`);
}

// The site: the explainer at the root, the calculator alone at calculator/,
// the five models side by side at compare/,
// and the embedding demo (a static page in public/demo/). Set BASE_PATH to
// host it under a subpath, for example BASE_PATH=/oregon-uhp-explainer/ for a
// GitHub Pages project site.
export default defineConfig({
  base: process.env['BASE_PATH'] ?? '/',
  build: {
    rollupOptions: {
      input: { index: page('./index.html'), calculator: page('./calculator/index.html'), compare: page('./compare/index.html') },
    },
  },
  plugins: [{
    name: 'explainer-blocks',
    // The explainer's tables and charts are built from the model and written
    // into index.html where its "uhp:" marker comments stand, in the dev
    // server and in the build, so the page holds them without any script.
    // The renderers are loaded through Vite on each call, so the dev server
    // picks up an edit to them or to the model on the next page load.
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        const { module } = await runnerImport<typeof import('./src/site/blocks')>(page('./src/site/blocks.ts'));
        // A release build sets UHP_SOURCE_REF to its tag, so its links to project files stay with that version.
        return module.renderBlocks(html, { sourceRef: process.env['UHP_SOURCE_REF'] });
      },
    },
  }, {
    name: 'share-tags',
    // Link previews: Open Graph and Twitter tags that show public/share-card.png when a
    // page is shared. They need full addresses, so they are written only when PUBLIC_URL
    // names where the site is published (the Pages workflow sets it). See src/site/share.ts.
    transformIndexHtml(html, ctx) {
      const publicUrl = (process.env['PUBLIC_URL'] ?? '').trim();
      if (!publicUrl) return html;
      return withShareTags(html, publicUrl, ctx.path.replace(/^\//, '').replace(/index\.html$/, ''));
    },
  }, {
    name: 'preview-banner',
    // A preview build (UHP_PREVIEW set to the live site's address) is published beside the
    // live site for feedback on unfinished work. Every page says so and stays out of search.
    transformIndexHtml: html => asPreview(html),
  }, {
    name: 'pin-static-pages',
    // The demo is a static page in public/, copied as it is. A release build points its
    // links to project files at the release's tag, like the pages above.
    writeBundle(options) {
      const ref = sourceRef(process.env['UHP_SOURCE_REF']);
      const demo = `${options.dir}/demo/index.html`;
      // The demo mounts the calculator too, so a preview build marks it like the other pages.
      if (existsSync(demo)) writeFileSync(demo, asPreview(pinFileLinks(readFileSync(demo, 'utf8'), ref)));
    },
  }, {
    name: 'ship-license',
    // The license travels with the built site as dist/LICENSE.txt.
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'LICENSE.txt', source: `${license}\n` });
    },
  }],
});
