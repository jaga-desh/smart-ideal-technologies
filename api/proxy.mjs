const ALLOWED_METHODS = new Set([
  'GET',
  'HEAD',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'OPTIONS',
]);

const INTERNAL_QUERY_PARAMS = new Set(['__path', 'path']);

const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

function getRenderOrigin() {
  const configuredOrigin = process.env.RENDER_API_ORIGIN?.trim();
  if (!configuredOrigin) return null;

  try {
    const parsed = new URL(configuredOrigin);
    if (
      parsed.protocol !== 'https:'
      || !parsed.hostname
      || parsed.username
      || parsed.password
      || parsed.pathname !== '/'
      || parsed.search
      || parsed.hash
    ) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function copyRequestHeaders(sourceHeaders) {
  const headers = new Headers();

  for (const [name, value] of sourceHeaders) {
    const lowerName = name.toLowerCase();
    if (
      HOP_BY_HOP_HEADERS.has(lowerName)
      || lowerName === 'host'
      || lowerName === 'content-length'
      || lowerName === 'accept-encoding'
      || lowerName === 'forwarded'
      || lowerName === 'x-real-ip'
      || lowerName.startsWith('x-forwarded-')
    ) {
      continue;
    }
    headers.append(name, value);
  }

  return headers;
}

function copyResponseHeaders(sourceHeaders) {
  const headers = new Headers();

  for (const [name, value] of sourceHeaders) {
    const lowerName = name.toLowerCase();
    if (
      HOP_BY_HOP_HEADERS.has(lowerName)
      || lowerName === 'content-length'
      || lowerName === 'content-encoding'
      || lowerName === 'set-cookie'
    ) {
      continue;
    }
    headers.append(name, value);
  }

  const setCookies = sourceHeaders.getSetCookie?.() ?? [];
  for (const cookie of setCookies) headers.append('set-cookie', cookie);
  if (setCookies.length === 0 && sourceHeaders.get('set-cookie')) {
    headers.append('set-cookie', sourceHeaders.get('set-cookie'));
  }

  return headers;
}

function makeError(message, status) {
  return Response.json(
    { error: message },
    {
      status,
      headers: { 'Cache-Control': 'private, no-store' },
    },
  );
}

function buildTargetUrl(requestUrl, renderOrigin) {
  const forwardedPaths = requestUrl.searchParams.getAll('__path');
  if (forwardedPaths.length !== 1) return null;

  const rawPath = forwardedPaths[0].replace(/^\/+/, '');
  const segments = rawPath ? rawPath.split('/') : [];
  const encodedSegments = [];

  for (const segment of segments) {
    let decodedSegment;
    try {
      decodedSegment = decodeURIComponent(segment);
    } catch {
      return null;
    }

    if (
      decodedSegment === '.'
      || decodedSegment === '..'
      || /[\\/\u0000-\u001f\u007f]/u.test(decodedSegment)
    ) {
      return null;
    }
    encodedSegments.push(encodeURIComponent(decodedSegment));
  }

  const target = new URL(renderOrigin);
  target.pathname = `/api${encodedSegments.length ? `/${encodedSegments.join('/')}` : ''}`;
  target.search = '';
  for (const [name, value] of requestUrl.searchParams) {
    if (!INTERNAL_QUERY_PARAMS.has(name)) target.searchParams.append(name, value);
  }
  return target;
}

export default {
  async fetch(request) {
    if (!ALLOWED_METHODS.has(request.method)) {
      return makeError('Method not allowed.', 405);
    }

    const renderOrigin = getRenderOrigin();
    if (!renderOrigin) {
      return makeError('API service is not configured.', 503);
    }

    const requestUrl = new URL(request.url);
    const target = buildTargetUrl(requestUrl, renderOrigin);
    if (!target) return makeError('Invalid API path.', 400);

    try {
      const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
      const upstream = await fetch(target, {
        method: request.method,
        headers: copyRequestHeaders(request.headers),
        body: hasBody ? await request.arrayBuffer() : undefined,
        redirect: 'manual',
      });

      const responseBody = [204, 205, 304].includes(upstream.status)
        ? null
        : upstream.body;
      return new Response(responseBody, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: copyResponseHeaders(upstream.headers),
      });
    } catch {
      return makeError('API request could not be completed.', 502);
    }
  },
};
