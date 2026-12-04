import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { banner } from './vite.config.ts';

const file = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// The example households as data: dist/lib/households.js exports the rows of the
// explainer's table for a site that lays them out itself. It carries the model
// that works them out and nothing of the page or the calculator. Runs after the
// other library builds and adds to dist/lib.
export default defineConfig({
  publicDir: false,
  plugins: [{
    name: 'ship-types',
    closeBundle() {
      copyFileSync(file('./src/oregon-uhp-households.d.ts'), file('./dist/lib/households.d.ts'));
    },
  }],
  build: {
    outDir: 'dist/lib',
    emptyOutDir: false,
    lib: {
      entry: 'src/households.ts',
      formats: ['es'],
      fileName: 'households',
    },
    rollupOptions: { output: { banner: banner.replace('calculator', 'example households') } },
  },
});
