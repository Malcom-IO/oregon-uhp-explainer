import { copyFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, runnerImport } from 'vite';
import { banner } from './vite.config.ts';

const file = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const PAGE = 'virtual:uhp-explainer-page';

// The explainer page as a module another site can import: dist/lib/explainer.js
// exports the page's HTML and `enhanceExplainer`, and dist/lib/explainer.css
// holds its styles. Runs after the calculator's library build and adds to
// dist/lib. The calculator is not bundled again: the module imports it from
// oregon-uhp.js beside it.
export default defineConfig({
  publicDir: false,
  plugins: [{
    name: 'explainer-page',
    // Before Vite's own resolver, which would otherwise find the calculator's source and bundle it.
    enforce: 'pre',
    resolveId(source) {
      if (source === PAGE) return `\0${PAGE}`;
      // The calculator is the package's other module, not a second copy in this one.
      if (/(^|\/)widget\/index(\.ts)?$/.test(source)) return { id: './oregon-uhp.js', external: true };
      return null;
    },
    // index.html with its tables and charts rendered from the model, as the site
    // build does, cut down to its page element.
    async load(id) {
      if (id !== `\0${PAGE}`) return null;
      const blocks = await runnerImport<typeof import('./src/site/blocks')>(file('./src/site/blocks.ts'));
      const fragment = await runnerImport<typeof import('./src/site/fragment')>(file('./src/site/fragment.ts'));
      const edition = await runnerImport<typeof import('./src/edition')>(file('./src/edition.ts'));
      const { version } = JSON.parse(readFileSync(file('./package.json'), 'utf8')) as { version: string };
      // A release build sets UHP_SOURCE_REF to its tag: the page then links to its own version's files and PDF.
      const ref = edition.module.sourceRef(process.env['UHP_SOURCE_REF']);
      const built = blocks.module.renderBlocks(readFileSync(file('./index.html'), 'utf8'), { sourceRef: ref });
      const element = fragment.module.pageElement(built, { version, ref });
      return `export default ${JSON.stringify(element)};`;
    },
    closeBundle() {
      copyFileSync(file('./src/site/oregon-uhp-explainer.d.ts'), file('./dist/lib/explainer.d.ts'));
    },
  }],
  build: {
    outDir: 'dist/lib',
    emptyOutDir: false,
    lib: {
      entry: 'src/site/explainer.ts',
      formats: ['es'],
      fileName: 'explainer',
      cssFileName: 'explainer',
    },
    rollupOptions: { output: { banner: banner.replace('calculator', 'explainer page') } },
  },
});
