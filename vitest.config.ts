import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    // The release and check scripts are plain Node modules, and so are their specs.
    include: ['src/**/*.spec.ts', 'scripts/**/*.spec.mjs'],
    // A spec that reads a stylesheet as text (import css from './x.css?raw')
    // gets the text; every other stylesheet import stays empty, as by default.
    css: { include: /\.css\?raw$/ },
  },
});
