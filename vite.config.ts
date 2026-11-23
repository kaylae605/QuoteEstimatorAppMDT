import { copyFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const pages = process.env.GITHUB_PAGES === 'true';
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'QuoteEstimatorAppMDT';

/** GitHub Pages serves unknown paths as 404.html, so the customer link can load directly. */
function pagesSpaFallback() {
  return {
    name: 'github-pages-spa',
    apply: 'build' as const,
    closeBundle() {
      if (!pages) return;
      copyFileSync('dist/index.html', 'dist/404.html');
    },
  };
}

export default defineConfig({
  base: pages ? `/${repo}/` : '/',
  plugins: [react(), pagesSpaFallback()],
});
