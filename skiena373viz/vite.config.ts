import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
// @ts-expect-error: a plain .mjs tool shared with the main site, no type declarations
import { currentVersion } from '../tools/stamp.mjs';

const at = (path: string): string => fileURLToPath(new URL(path, import.meta.url));
const SITE = at('../');

/**
 * The page is one of the main site's pages (cse373/index.html): it loads the site's stylesheet, icon and shared
 * scripts (core.js adds the feedback button, account.js the sign-in). They are added after Vite has processed the
 * page, so Vite leaves them alone, with the same ?v= version tools/stamp.mjs writes into every other page.
 * In development the site's assets/ folder is served next to the app, so the page looks the same there.
 */
function siteChrome(): Plugin {
  const types: Record<string, string> = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
  return {
    name: 'site-chrome',
    transformIndexHtml: {
      order: 'post',
      handler: () => {
        const v = (currentVersion as () => string)();
        return [
          { tag: 'link', attrs: { rel: 'stylesheet', href: `../assets/css/style.css?v=${v}` }, injectTo: 'head' },
          { tag: 'link', attrs: { rel: 'icon', type: 'image/svg+xml', href: `../assets/logo.svg?v=${v}` }, injectTo: 'head' },
          { tag: 'script', attrs: { src: `../assets/js/core.js?v=${v}` }, injectTo: 'body' },
          { tag: 'script', attrs: { src: `../assets/js/account.js?v=${v}` }, injectTo: 'body' },
          { tag: 'script', attrs: { defer: true, src: '/_vercel/insights/script.js' }, injectTo: 'body' },
        ];
      },
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = normalize(decodeURIComponent((req.url ?? '').split('?')[0] ?? ''));
        if (!path.startsWith('/assets/')) return next();
        const file = join(SITE, path);
        if (!file.startsWith(join(SITE, 'assets')) || !existsSync(file) || !statSync(file).isFile()) return next();
        res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream');
        createReadStream(file).pipe(res);
      });
    },
  };
}

export default defineConfig({
  // Relative by default, so the build works at any subpath (GitHub Pages project sites included).
  // Override with VITE_BASE=/some/path/ only if absolute asset URLs are needed.
  base: process.env['VITE_BASE'] ?? './',
  // The build is the main site's CSE 373 page: cse373/index.html plus its scripts in cse373/assets/.
  build: { outDir: at('../cse373'), emptyOutDir: true },
  // Parallel dev servers must not share an optimiser cache: give each its own VITE_CACHE_DIR.
  cacheDir: process.env['VITE_CACHE_DIR'] ?? 'node_modules/.vite',
  plugins: [react(), siteChrome()],
  resolve: {
    alias: [
      { find: /^@core$/, replacement: at('./src/core/index.ts') },
      { find: /^@core\//, replacement: at('./src/core/') },
      { find: /^@ui$/, replacement: at('./src/ui/index.ts') },
      { find: /^@ui\//, replacement: at('./src/ui/') },
    ],
  },
  test: {
    // Pure algorithm tests stay in node (fast). Component tests start with
    // the docblock: // @vitest-environment jsdom
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
    testTimeout: 5000,
  },
});
