import assert from 'node:assert/strict';
import test from 'node:test';
import proxy from '../api/proxy.mjs';

const API_ORIGIN = 'https://api.example.test';

async function captureForwardedUrl(t, incomingUrl) {
  const previousOrigin = process.env.RENDER_API_ORIGIN;
  process.env.RENDER_API_ORIGIN = API_ORIGIN;
  t.after(() => {
    if (previousOrigin === undefined) delete process.env.RENDER_API_ORIGIN;
    else process.env.RENDER_API_ORIGIN = previousOrigin;
  });

  let forwardedUrl;
  t.mock.method(globalThis, 'fetch', async (url) => {
    forwardedUrl = new URL(url);
    return new Response('ok', { status: 200 });
  });

  const response = await proxy.fetch(new Request(incomingUrl));
  assert.equal(response.status, 200);
  return forwardedUrl;
}

test('proxy removes Vercel routing parameters and preserves normal filters', async (t) => {
  const target = await captureForwardedUrl(
    t,
    'https://site.example.test/api/proxy?__path=admin/contact-submissions&path=admin/contact-submissions&q=Jane%20Doe&from=2026-01-01&to=2026-01-31&page=2',
  );

  assert.equal(target.origin, API_ORIGIN);
  assert.equal(target.pathname, '/api/admin/contact-submissions');
  assert.equal(target.searchParams.has('__path'), false);
  assert.equal(target.searchParams.has('path'), false);
  assert.deepEqual([...target.searchParams.entries()], [
    ['q', 'Jane Doe'],
    ['from', '2026-01-01'],
    ['to', '2026-01-31'],
    ['page', '2'],
  ]);
});

test('proxy preserves explicitly empty submission filters', async (t) => {
  const target = await captureForwardedUrl(
    t,
    'https://site.example.test/api/proxy?__path=admin/contact-submissions&path=admin/contact-submissions&q=&from=&to=&page=1',
  );

  assert.deepEqual([...target.searchParams.entries()], [
    ['q', ''],
    ['from', ''],
    ['to', ''],
    ['page', '1'],
  ]);
});
