import assert from 'node:assert/strict';
import test from 'node:test';

const testEnvironment = {
  NODE_ENV: 'test',
  DB_HOST: '127.0.0.1',
  DB_PORT: '3306',
  DB_USER: 'unit_test_app',
  DB_PASSWORD: 'unit-test-only-value',
  DB_NAME: 'unit_test_db',
  DB_CONNECTION_LIMIT: '1',
  CLIENT_ORIGIN: 'http://127.0.0.1:5173',
  ADMIN_SESSION_SECRET: 'unit-test-session-secret-with-more-than-32-bytes',
  DB_SSL_CA: '',
};
const priorEnvironment = new Map(
  Object.keys(testEnvironment).map((name) => [name, process.env[name]]),
);
Object.assign(process.env, testEnvironment);
const [
  { createAdminContactSubmissionHandlers, parseStoredContactMessage },
  { adminContactSubmissionQuerySchema },
  { requireAdmin, requireCsrf },
  { default: app },
] = await Promise.all([
  import('../src/controllers/adminContactSubmissionController.js'),
  import('../src/validators/adminContactSubmissionSchema.js'),
  import('../src/middleware/adminSecurity.js'),
  import('../src/app.js'),
]);
for (const [name, value] of priorEnvironment) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

function makeResponse() {
  return {
    body: undefined,
    statusCode: 200,
    headers: {},
    set(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test('contact message parser extracts the public form subject and phone, and preserves legacy messages', () => {
  assert.deepEqual(parseStoredContactMessage('Subject: Website redesign\nPhone: +1 555 0100\n\nPlease contact me.'), {
    subject: 'Website redesign',
    phone: '+1 555 0100',
    message: 'Please contact me.',
  });
  assert.deepEqual(parseStoredContactMessage('A legacy message without the current contact form prefix.'), {
    subject: '',
    phone: '',
    message: 'A legacy message without the current contact form prefix.',
  });
});

test('submission listing validates filters, uses bound SQL values, and orders newest first', async () => {
  const calls = [];
  const database = {
    async execute(sql, values) {
      calls.push({ sql, values });
      if (sql.includes('COUNT(*)')) return [[{ total: '1' }], []];
      return [[{
        id: '7',
        name: 'A Customer',
        email: 'customer@example.test',
        company: null,
        service: null,
        message: 'Subject: Website redesign\nPhone: +1 555 0100\n\nPlease contact me.',
        created_at: '2026-01-02T03:04:05.000Z',
      }], []];
    },
  };
  const handlers = createAdminContactSubmissionHandlers({ database });
  const req = { query: { q: ' 100%_safe ', from: '2026-01-01', to: '2026-01-31', page: '2' } };
  const res = makeResponse();
  await handlers.listContactSubmissions(req, res, (error) => { throw error; });

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Cache-Control'], 'private, no-store');
  assert.equal(res.body.pagination.page, 2);
  assert.equal(res.body.pagination.total, 1);
  assert.equal(res.body.submissions[0].phone, '+1 555 0100');
  assert.equal(res.body.submissions[0].subject, 'Website redesign');
  assert.equal(res.body.submissions[0].message, 'Please contact me.');
  assert.match(calls[0].sql, /LOCATE\(LOWER\(\?\)/u);
  assert.doesNotMatch(calls[0].sql, /100%_safe/u);
  assert.deepEqual(calls[0].values, ['100%_safe', '2026-01-01 00:00:00', '2026-01-31 00:00:00']);
  assert.match(calls[1].sql, /ORDER BY created_at DESC, id DESC/u);
  assert.match(calls[1].sql, /LIMIT 25 OFFSET 25\s*$/u);
  assert.deepEqual(calls[1].values, ['100%_safe', '2026-01-01 00:00:00', '2026-01-31 00:00:00']);
});

test('submission listing validates only req.query, not Express request path metadata', async () => {
  const req = {
    path: '/api/admin/contact-submissions',
    query: { q: '', from: '', to: '', page: '1' },
  };
  const pathLeakParse = adminContactSubmissionQuerySchema.safeParse({
    path: req.path,
    ...req.query,
  });
  assert.equal(pathLeakParse.success, false);
  assert.equal(pathLeakParse.error.issues[0].message, 'Unrecognized key: "path"');

  const handlers = createAdminContactSubmissionHandlers({
    database: {
      async execute(sql) {
        if (sql.includes('COUNT(*)')) return [[{ total: '0' }], []];
        return [[], []];
      },
    },
  });
  const res = makeResponse();
  await handlers.listContactSubmissions(req, res, (error) => { throw error; });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, {
    submissions: [],
    pagination: { page: 1, pageSize: 25, total: 0, totalPages: 0 },
  });
});

test('empty or omitted search and date filters load all submissions without WHERE clauses', async () => {
  for (const query of [
    { page: '1' },
    { q: '', from: '', to: '', page: '1' },
  ]) {
    const calls = [];
    const database = {
      async execute(sql, values) {
        calls.push({ sql, values });
        if (sql.includes('COUNT(*)')) return [[{ total: '2' }], []];
        return [[
          { id: '2', name: 'New Customer', email: 'new@example.test', company: null, service: null, message: 'Latest enquiry', created_at: '2026-01-02T03:04:05.000Z' },
          { id: '1', name: 'Earlier Customer', email: 'earlier@example.test', company: null, service: null, message: 'Earlier enquiry', created_at: '2026-01-01T03:04:05.000Z' },
        ], []];
      },
    };
    const handlers = createAdminContactSubmissionHandlers({ database });
    const res = makeResponse();
    await handlers.listContactSubmissions({ query }, res, (error) => { throw error; });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.pagination.total, 2);
    assert.deepEqual(res.body.submissions.map(({ id }) => id), ['2', '1']);
    assert.doesNotMatch(calls[0].sql, /\sWHERE\s/u);
    assert.doesNotMatch(calls[1].sql, /\sWHERE\s/u);
    assert.match(calls[1].sql, /LIMIT 25 OFFSET 0\s*$/u);
    assert.deepEqual(calls[0].values, []);
    assert.deepEqual(calls[1].values, []);
  }
});

test('pagination uses server-derived integer literals while keeping each filter bound', async () => {
  const cases = [
    { query: { page: '1' }, expectedOffset: 0, expectedValues: [] },
    { query: { q: 'Ada Lovelace', page: '2' }, expectedOffset: 25, expectedValues: ['Ada Lovelace'] },
    { query: { from: '2026-03-01', page: '3' }, expectedOffset: 50, expectedValues: ['2026-03-01 00:00:00'] },
    { query: { to: '2026-03-31', page: '4' }, expectedOffset: 75, expectedValues: ['2026-03-31 00:00:00'] },
  ];

  for (const { query, expectedOffset, expectedValues } of cases) {
    const calls = [];
    const handlers = createAdminContactSubmissionHandlers({
      database: {
        async execute(sql, values) {
          calls.push({ sql, values });
          if (sql.includes('COUNT(*)')) return [[{ total: '0' }], []];
          return [[], []];
        },
      },
    });
    const res = makeResponse();
    await handlers.listContactSubmissions({ query }, res, (error) => { throw error; });

    assert.equal(res.statusCode, 200);
    assert.match(calls[1].sql, new RegExp(`LIMIT 25 OFFSET ${expectedOffset}\\s*$`, 'u'));
    assert.doesNotMatch(calls[1].sql, /LIMIT\s+\?|OFFSET\s+\?/u);
    assert.deepEqual(calls[0].values, expectedValues);
    assert.deepEqual(calls[1].values, expectedValues);
  }
});

test('invalid calendar dates and reversed date ranges are rejected before querying', async () => {
  let queryCount = 0;
  const handlers = createAdminContactSubmissionHandlers({
    database: { async execute() { queryCount += 1; return [[], []]; } },
  });

  for (const query of [
    { from: '2026-02-30', page: '1' },
    { from: '2026-02-20', to: '2026-02-01', page: '1' },
    { q: 'x'.repeat(101), page: '1' },
    { unexpected: 'value', page: '1' },
  ]) {
    const res = makeResponse();
    await handlers.listContactSubmissions({ query }, res, (error) => { throw error; });
    assert.equal(res.statusCode, 400);
  }
  assert.equal(queryCount, 0);
});

test('deletion uses an exact parameterized ID and returns not found for absent records', async () => {
  const calls = [];
  const handlers = createAdminContactSubmissionHandlers({
    database: {
      async execute(sql, values) {
        calls.push({ sql, values });
        return [{ affectedRows: 1 }, []];
      },
    },
  });
  const res = makeResponse();
  await handlers.deleteContactSubmission({ params: { id: '184467' } }, res, (error) => { throw error; });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.message, 'Submission deleted.');
  assert.deepEqual(calls, [{ sql: 'DELETE FROM contact_submissions WHERE id = ?', values: ['184467'] }]);

  const missingHandlers = createAdminContactSubmissionHandlers({
    database: { async execute() { return [{ affectedRows: 0 }, []]; } },
  });
  const missing = makeResponse();
  await missingHandlers.deleteContactSubmission({ params: { id: '123' } }, missing, (error) => { throw error; });
  assert.equal(missing.statusCode, 404);
});

test('malformed submission IDs are rejected without executing SQL', async () => {
  let queryCount = 0;
  const handlers = createAdminContactSubmissionHandlers({
    database: { async execute() { queryCount += 1; return [{ affectedRows: 0 }, []]; } },
  });
  const res = makeResponse();
  await handlers.deleteContactSubmission({ params: { id: '1 OR 1=1' } }, res, (error) => { throw error; });
  assert.equal(res.statusCode, 400);
  assert.equal(queryCount, 0);
});

test('admin middleware rejects unauthenticated reads and CSRF middleware rejects unverified mutations', () => {
  const unauthorized = makeResponse();
  let unauthorizedNext = false;
  requireAdmin({ session: undefined }, unauthorized, () => { unauthorizedNext = true; });
  assert.equal(unauthorized.statusCode, 401);
  assert.equal(unauthorizedNext, false);

  const forbidden = makeResponse();
  let csrfNext = false;
  requireCsrf({ get: () => undefined, session: { csrfToken: 'expected' } }, forbidden, () => { csrfNext = true; });
  assert.equal(forbidden.statusCode, 403);
  assert.equal(csrfNext, false);
});

test('submission API routes reject unauthenticated list and delete requests', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const { port } = server.address();
  try {
    const listResponse = await fetch(`http://127.0.0.1:${port}/api/admin/contact-submissions`);
    const deleteResponse = await fetch(`http://127.0.0.1:${port}/api/admin/contact-submissions/123`, { method: 'DELETE' });
    assert.equal(listResponse.status, 401);
    assert.deepEqual(await listResponse.json(), { message: 'Authentication is required.' });
    assert.equal(deleteResponse.status, 401);
    assert.deepEqual(await deleteResponse.json(), { message: 'Authentication is required.' });
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
