// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The Python ETL package lives in ./src, so the website source lives in ./web.
export default defineConfig({
  site: 'https://depi-tasks-pi.vercel.app',
  srcDir: './web',
  publicDir: './public',
  outDir: './dist',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap()],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
