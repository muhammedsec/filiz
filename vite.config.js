import { defineConfig } from 'vite';

// Relative base keeps the build portable on GitHub Pages project sites
// (https://<user>.github.io/<repo>/) and on local preview.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
  },
});
