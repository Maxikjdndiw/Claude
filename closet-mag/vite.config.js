import { defineConfig } from 'vite';
import { SITE_NAME } from './src/config.js';

// Keeps the site name in one place: index.html placeholders and the web manifest are filled from config.js.
function siteName() {
  const manifest = () =>
    JSON.stringify(
      {
        name: SITE_NAME,
        short_name: SITE_NAME,
        lang: 'de',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      null,
      2,
    );

  return {
    name: 'site-name',
    transformIndexHtml: (html) => html.replaceAll('%SITE_NAME%', SITE_NAME),
    configureServer(server) {
      server.middlewares.use('/manifest.webmanifest', (_req, res) => {
        res.setHeader('Content-Type', 'application/manifest+json');
        res.end(manifest());
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifest() });
    },
  };
}

export default defineConfig({
  plugins: [siteName()],
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
  optimizeDeps: { exclude: ['@imgly/background-removal'] },
});
