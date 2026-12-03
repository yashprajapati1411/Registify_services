import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ isPreview }) => ({
  appType: isPreview ? 'mpa' : 'spa',
  plugins: [
    react(),
    {
      name: 'preview-generated-routes',
      async configurePreviewServer(server) {
        const directory = resolve(server.config.root, server.config.build.outDir);
        const rules = await readFile(resolve(directory, '_redirects'), 'utf8');
        const redirects = new Map(rules.trim().split(/\r?\n/)
          .map(line => line.split(/\s+/))
          .filter(([, , status]) => status === '301')
          .map(([source, target]) => [source, target]));
        const sitemap = await readFile(resolve(directory, 'sitemap.xml'), 'utf8');
        const paths = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname));
        paths.add('/admin');
        server.middlewares.use((request, response, next) => {
          const url = new URL(request.url || '/', 'http://localhost');
          const destination = redirects.get(url.pathname.replace(/\/+$/, ''));
          if (!destination) {
            const path = url.pathname.replace(/\/+$/, '') || '/';
            if (paths.has(path)) request.url = (path === '/' ? '/index' : path) + '.html' + url.search;
            return next();
          }
          response.writeHead(301, { Location: destination + url.search }).end();
        });
        const errorPage = await readFile(resolve(directory, '404.html'));
        return () => server.middlewares.use((_request, response) => {
          response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(errorPage);
        });
      },
    },
  ],
  build: { chunkSizeWarningLimit: 1200 },
}));
