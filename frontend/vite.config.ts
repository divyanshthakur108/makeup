import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

const PUBLIC_ROUTES = ['/', '/about', '/services', '/portfolio', '/booking', '/contact', '/faq', '/privacy', '/credits'];

/**
 * Emits robots.txt (always) and sitemap.xml + absolute social-preview URLs (only when VITE_SITE_URL is set,
 * because both require the real domain). Static tags matter: link-preview crawlers do not run JavaScript.
 */
function seoFiles(siteUrl: string): Plugin {
  const base = siteUrl.replace(/\/+$/, '');
  return {
    name: 'monia-seo-files',
    apply: 'build',
    transformIndexHtml(html) {
      const tags = [
        '<meta property="og:type" content="website" />',
        '<meta property="og:site_name" content="Monia Makeup Artist" />',
        '<meta property="og:title" content="Monia Makeup Artist" />',
        '<meta property="og:description" content="Bridal and occasion makeup artistry by Monia." />',
        '<meta name="twitter:card" content="summary_large_image" />',
        ...(base ? [`<meta property="og:url" content="${base}/" />`, `<meta property="og:image" content="${base}/og-cover.jpg" />`, `<link rel="canonical" href="${base}/" />`] : []),
      ];
      return html.replace('</head>', `    ${tags.join('\n    ')}\n  </head>`);
    },
    generateBundle() {
      const robots = ['User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /api/', ...(base ? [`Sitemap: ${base}/sitemap.xml`] : [])].join('\n') + '\n';
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
      if (base) {
        const urls = PUBLIC_ROUTES.map((r) => `  <url><loc>${base}${r === '/' ? '/' : r}</loc></url>`).join('\n');
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n` });
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_PROXY_TARGET || 'http://localhost:5050';
  const proxy = { '/api': { target, changeOrigin: true }, '/uploads': { target, changeOrigin: true } };
  return {
    plugins: [react(), seoFiles(env.VITE_SITE_URL || '')],
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
    build: {
      rollupOptions: {
        output: {
          // Separate long-lived vendor chunks: they cache across deployments and load in parallel.
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
            if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) return 'motion';
            if (id.includes('react-router') || id.includes('@remix-run')) return 'router';
            if (id.includes('@tanstack')) return 'query';
            return undefined;
          },
        },
      },
    },
    server: { port: 5180, strictPort: true, proxy },
    preview: { port: 4180, strictPort: true, proxy },
  };
});
