const configuredApiOrigin = process.env.RENDER_API_ORIGIN?.trim();

if (!configuredApiOrigin) {
  throw new Error('Set RENDER_API_ORIGIN to the HTTPS origin of the Render API.');
}

let apiOriginUrl;
try {
  apiOriginUrl = new URL(configuredApiOrigin);
} catch {
  throw new Error('RENDER_API_ORIGIN must be a valid HTTPS origin.');
}

if (
  apiOriginUrl.protocol !== 'https:'
  || apiOriginUrl.username
  || apiOriginUrl.password
  || apiOriginUrl.pathname !== '/'
  || apiOriginUrl.search
  || apiOriginUrl.hash
) {
  throw new Error('RENDER_API_ORIGIN must be a valid HTTPS origin.');
}

const apiOrigin = apiOriginUrl.origin;

export const config = {
  framework: 'vite',
  installCommand: 'npm ci',
  buildCommand: 'npm run build',
  outputDirectory: 'client/dist',
  trailingSlash: false,
  rewrites: [
    // Keep the API proxy first so API requests never fall through to React Router.
    { source: '/api', destination: `${apiOrigin}/api` },
    { source: '/api/:path*', destination: `${apiOrigin}/api/:path*` },
    { source: '/about', destination: '/about/index.html' },
    { source: '/services', destination: '/services/index.html' },
    { source: '/contact', destination: '/contact/index.html' },
    { source: '/admin', destination: '/index.html' },
    { source: '/admin/:path*', destination: '/index.html' },
    { source: '/:path*', destination: '/index.html' },
  ],
};
