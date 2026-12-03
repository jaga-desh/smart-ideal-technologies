import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getPageSeo, normalizeSiteOrigin, PAGE_SEO } from '../seoConfig.js';

const siteOrigin = normalizeSiteOrigin(import.meta.env.VITE_SITE_URL);

function upsertMeta(attribute, key, value) {
  const head = document.head;
  const matches = [...head.querySelectorAll(`meta[${attribute}="${key}"]`)];
  if (!value) {
    matches.forEach((element) => element.remove());
    return;
  }

  const element = matches.shift() ?? document.createElement('meta');
  element.setAttribute(attribute, key);
  element.setAttribute('content', value);
  if (!element.isConnected) head.append(element);
  matches.forEach((duplicate) => duplicate.remove());
}

function upsertCanonical(href) {
  const matches = [...document.head.querySelectorAll('link[rel="canonical"]')];
  if (!href) {
    matches.forEach((element) => element.remove());
    return;
  }

  const element = matches.shift() ?? document.createElement('link');
  element.setAttribute('rel', 'canonical');
  element.setAttribute('href', href);
  if (!element.isConnected) document.head.append(element);
  matches.forEach((duplicate) => duplicate.remove());
}

export default function PageSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const normalizedPath = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
    if (normalizedPath === '/admin' || normalizedPath.startsWith('/admin/')) {
      document.title = 'Admin | Smart Ideal Technologies';
      upsertMeta('name', 'description', '');
      upsertMeta('name', 'robots', 'noindex,nofollow');
      upsertCanonical('');
      upsertMeta('property', 'og:site_name', '');
      upsertMeta('property', 'og:title', '');
      upsertMeta('property', 'og:description', '');
      upsertMeta('property', 'og:type', '');
      upsertMeta('property', 'og:locale', '');
      upsertMeta('property', 'og:url', '');
      upsertMeta('name', 'twitter:card', '');
      upsertMeta('name', 'twitter:title', '');
      upsertMeta('name', 'twitter:description', '');
      document.head.querySelector('script[data-sit-structured-data]')?.remove();
      return;
    }

    if (!Object.hasOwn(PAGE_SEO, normalizedPath)) {
      const title = 'Page not found | Smart Ideal Technologies';
      const description = 'The requested page could not be found. Return to Smart Ideal Technologies to continue browsing.';
      document.title = title;
      upsertMeta('name', 'description', description);
      upsertMeta('name', 'robots', 'noindex,follow');
      upsertCanonical('');
      upsertMeta('property', 'og:site_name', 'Smart Ideal Technologies');
      upsertMeta('property', 'og:title', title);
      upsertMeta('property', 'og:description', description);
      upsertMeta('property', 'og:type', 'website');
      upsertMeta('property', 'og:locale', 'en_US');
      upsertMeta('property', 'og:url', '');
      upsertMeta('name', 'twitter:card', 'summary');
      upsertMeta('name', 'twitter:title', title);
      upsertMeta('name', 'twitter:description', description);
      document.head.querySelector('script[data-sit-structured-data]')?.remove();
      return;
    }

    const page = getPageSeo(pathname, siteOrigin);
    document.title = page.title;
    document.head.querySelector('meta[name="sit-seo-marker"]')?.remove();

    upsertMeta('name', 'description', page.description);
    upsertMeta('name', 'robots', '');
    upsertCanonical(page.canonicalUrl);
    upsertMeta('property', 'og:site_name', 'Smart Ideal Technologies');
    upsertMeta('property', 'og:title', page.title);
    upsertMeta('property', 'og:description', page.description);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:locale', 'en_US');
    upsertMeta('property', 'og:url', page.canonicalUrl);
    upsertMeta('name', 'twitter:card', 'summary');
    upsertMeta('name', 'twitter:title', page.title);
    upsertMeta('name', 'twitter:description', page.description);

    let structuredData = document.head.querySelector('script[data-sit-structured-data]');
    if (!structuredData) {
      structuredData = document.createElement('script');
      structuredData.type = 'application/ld+json';
      structuredData.dataset.sitStructuredData = '';
      document.head.append(structuredData);
    }
    structuredData.textContent = JSON.stringify(page.structuredData).replaceAll('<', '\\u003c');
  }, [pathname]);

  return null;
}
