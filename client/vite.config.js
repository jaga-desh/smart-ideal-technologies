import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { getPageSeo, normalizeSiteOrigin, PAGE_PATHS, renderSeoHead } from './src/seoConfig.js';

function xmlEscape(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function applyPageMetadata(html, page) {
  const rendered = renderSeoHead(page);
  const title = rendered.match(/<title>[\s\S]*?<\/title>/)?.[0];
  const marker = /<meta name="sit-seo-marker" content="replace-at-build"\s*\/?>/;
  if (!title || !marker.test(html)) {
    throw new Error('The SEO metadata marker is missing from client/index.html.');
  }

  const metadata = rendered.replace(title, '').trim();
  return html
    .replace(/<title>[\s\S]*?<\/title>/, title)
    .replace(marker, metadata);
}

function seoOutputPlugin(configuredSiteUrl) {
  let outputDirectory;

  return {
    name: 'smart-ideal-static-seo',
    apply: 'build',
    configResolved(config) {
      outputDirectory = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      if (!configuredSiteUrl) {
        throw new Error('Set VITE_SITE_URL to the approved production HTTPS origin before building.');
      }

      const siteOrigin = normalizeSiteOrigin(configuredSiteUrl);
      const baseHtml = readFileSync(resolve(outputDirectory, 'index.html'), 'utf8');

      for (const path of PAGE_PATHS) {
        const pageHtml = applyPageMetadata(baseHtml, getPageSeo(path, siteOrigin));
        const outputPath = path === '/'
          ? resolve(outputDirectory, 'index.html')
          : resolve(outputDirectory, path.slice(1), 'index.html');
        mkdirSync(dirname(outputPath), { recursive: true });
        writeFileSync(outputPath, pageHtml, 'utf8');
      }

      const sitemapEntries = PAGE_PATHS.map((path) => {
        const location = new URL(path, `${siteOrigin}/`).href;
        return `  <url><loc>${xmlEscape(location)}</loc></url>`;
      });
      const sitemap = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...sitemapEntries,
        '</urlset>',
        '',
      ].join('\n');
      const robots = [
        'User-agent: *',
        'Allow: /',
        `Sitemap: ${siteOrigin}/sitemap.xml`,
        '',
      ].join('\n');

      writeFileSync(resolve(outputDirectory, 'sitemap.xml'), sitemap, 'utf8');
      writeFileSync(resolve(outputDirectory, 'robots.txt'), robots, 'utf8');
    },
  };
}

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, process.cwd(), '');
  const configuredSiteUrl = environment.VITE_SITE_URL?.trim() ?? '';
  if (mode === 'production' && !configuredSiteUrl) {
    throw new Error('Set VITE_SITE_URL to the approved production HTTPS origin before building.');
  }
  normalizeSiteOrigin(configuredSiteUrl);

  return {
    plugins: [react(), seoOutputPlugin(configuredSiteUrl)],
    server: {
      port: 5173,
      proxy: {
        '/api': 'http://localhost:4000',
      },
    },
  };
});
