export const SITE_NAME = 'Smart Ideal Technologies';

export const PAGE_SEO = Object.freeze({
  '/': {
    title: 'Smart Ideal Technologies | Web, Application & UI/UX Design',
    description: 'Smart Ideal Technologies designs and develops websites and applications around client goals and audiences, with Symfony and React expertise.',
    type: 'website',
  },
  '/about': {
    title: 'About Smart Ideal Technologies | Web and Application Development',
    description: 'Learn about Smart Ideal Technologies’ web and application design, client-focused approach, and Symfony and React full-stack expertise.',
    type: 'AboutPage',
  },
  '/services': {
    title: 'Web, Application and Development Services | Smart Ideal Technologies',
    description: 'Explore web and application design, UI/UX, front-end development, Symfony back-end development, React, and full-stack services.',
    type: 'CollectionPage',
  },
  '/contact': {
    title: 'Contact Smart Ideal Technologies | Web and Application Projects',
    description: 'Contact Smart Ideal Technologies to discuss web design, application design, user experience, or full-stack development.',
    type: 'ContactPage',
  },
});

export const PAGE_PATHS = Object.freeze(Object.keys(PAGE_SEO));

const serviceItems = [
  {
    name: 'Web Design and Development',
    description: 'Design and develop websites shaped around client business goals and target audiences.',
  },
  {
    name: 'Application Design and Development',
    description: 'Design and develop visually appealing, user-friendly applications around project goals.',
  },
  {
    name: 'UI/UX Design',
    description: 'Use user research, design thinking, visual design, and prototyping to shape user experiences.',
  },
  {
    name: 'Front-end Development',
    description: 'Build responsive, interactive front-end experiences with React.',
  },
  {
    name: 'Symfony Backend Development',
    description: 'Develop structured web application back ends with Symfony and its MVC architecture.',
  },
  {
    name: 'React Development',
    description: 'Build dynamic, interactive user interfaces with React’s component-based approach.',
  },
  {
    name: 'Full-stack Development',
    description: 'Connect application front ends and back ends through Symfony and React expertise.',
  },
];

export function normalizeSiteOrigin(value) {
  if (!value?.trim()) return '';

  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error('VITE_SITE_URL must be an approved HTTPS origin.');
  }

  if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('VITE_SITE_URL must be an approved HTTPS origin without a path, query, or fragment.');
  }

  return url.origin;
}

function organization(origin) {
  return {
    '@type': 'Organization',
    name: SITE_NAME,
    description: 'Web and application design, user experience, front-end development, and Symfony and React full-stack expertise.',
    ...(origin ? { url: origin, '@id': `${origin}/#organization` } : {}),
  };
}

export function getPageSeo(pathname, origin = '') {
  const normalizedPath = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  const path = Object.hasOwn(PAGE_SEO, normalizedPath) ? normalizedPath : '/';
  const page = PAGE_SEO[path];
  const canonicalUrl = origin ? new URL(path, `${origin}/`).href : '';
  const company = organization(origin);
  let structuredData;

  if (path === '/') {
    structuredData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          name: SITE_NAME,
          description: page.description,
          ...(canonicalUrl ? { url: canonicalUrl, '@id': `${canonicalUrl}#website` } : {}),
          publisher: origin ? { '@id': `${origin}/#organization` } : company,
        },
        company,
      ],
    };
  } else if (path === '/services') {
    structuredData = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: page.title,
      description: page.description,
      ...(canonicalUrl ? { url: canonicalUrl } : {}),
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: serviceItems.map((service, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'Service',
            name: service.name,
            description: service.description,
            provider: origin ? { '@id': `${origin}/#organization` } : company,
          },
        })),
      },
      publisher: origin ? { '@id': `${origin}/#organization` } : company,
    };
  } else {
    structuredData = {
      '@context': 'https://schema.org',
      '@type': page.type,
      name: page.title,
      description: page.description,
      ...(canonicalUrl ? { url: canonicalUrl } : {}),
      about: origin ? { '@id': `${origin}/#organization` } : company,
      publisher: origin ? { '@id': `${origin}/#organization` } : company,
    };
  }

  return { ...page, path, canonicalUrl, structuredData };
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function metaTag(attribute, key, value) {
  return `<meta ${attribute}="${escapeHtml(key)}" content="${escapeHtml(value)}" />`;
}

export function renderSeoHead(page) {
  const tags = [
    `<title>${escapeHtml(page.title)}</title>`,
    metaTag('name', 'description', page.description),
    ...(page.canonicalUrl ? [`<link rel="canonical" href="${escapeHtml(page.canonicalUrl)}" />`] : []),
    metaTag('property', 'og:site_name', SITE_NAME),
    metaTag('property', 'og:title', page.title),
    metaTag('property', 'og:description', page.description),
    metaTag('property', 'og:type', 'website'),
    metaTag('property', 'og:locale', 'en_US'),
    ...(page.canonicalUrl ? [metaTag('property', 'og:url', page.canonicalUrl)] : []),
    metaTag('name', 'twitter:card', 'summary'),
    metaTag('name', 'twitter:title', page.title),
    metaTag('name', 'twitter:description', page.description),
    `<script type="application/ld+json" data-sit-structured-data>${JSON.stringify(page.structuredData).replaceAll('<', '\\u003c')}</script>`,
  ];

  return tags.join('\n    ');
}
