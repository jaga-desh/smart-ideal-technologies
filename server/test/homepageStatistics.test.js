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
  { createHomepageStatisticsHandlers },
  { homepageStatisticsSchema },
  { requireCsrf },
  { default: app },
] = await Promise.all([
  import('../src/controllers/homepageStatisticsController.js'),
  import('../src/validators/homepageStatisticsSchema.js'),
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

test('statistics schema accepts zero and maximum unsigned INT values only as whole numbers', () => {
  assert.equal(homepageStatisticsSchema.safeParse({
    yearsInOperation: 0,
    projectsDelivered: 4294967295,
    clientsSupported: 12,
  }).success, true);

  for (const value of [-1, 1.5, 4294967296, Number.MAX_SAFE_INTEGER, '3']) {
    assert.equal(homepageStatisticsSchema.safeParse({
      yearsInOperation: value,
      projectsDelivered: 10,
      clientsSupported: 10,
    }).success, false);
  }
  assert.equal(homepageStatisticsSchema.safeParse({
    yearsInOperation: 1,
    projectsDelivered: 2,
  }).success, false);
});

test('public statistics endpoint handler returns only the saved values and keeps empty values null', async () => {
  const queries = [];
  const handlers = createHomepageStatisticsHandlers({
    database: {
      async execute(sql, values = []) {
        queries.push({ sql, values });
        return [[{
          years_in_operation: 5,
          projects_delivered: 38,
          clients_supported: null,
        }], []];
      },
    },
  });
  const res = makeResponse();
  await handlers.getPublicHomepageStatistics({}, res, (error) => { throw error; });

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Cache-Control'], 'no-store');
  assert.deepEqual(res.body, {
    statistics: { yearsInOperation: 5, projectsDelivered: 38, clientsSupported: null },
  });
  assert.equal(queries.length, 1);
  assert.match(queries[0].sql, /FROM company_profile WHERE id = 1/u);
  assert.deepEqual(queries[0].values, []);
});

test('admin statistics save uses the existing company profile row and bound values', async () => {
  const calls = [];
  const handlers = createHomepageStatisticsHandlers({
    database: {
      async execute(sql, values) {
        calls.push({ sql, values });
        return [{ affectedRows: 1 }, []];
      },
    },
  });
  const body = { yearsInOperation: 8, projectsDelivered: 125, clientsSupported: 44 };
  const res = makeResponse();
  await handlers.saveAdminHomepageStatistics({ body, admin: { id: 9 } }, res, (error) => { throw error; });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.message, 'Homepage statistics saved.');
  assert.deepEqual(res.body.statistics, body);
  assert.match(calls[0].sql, /INSERT INTO company_profile/u);
  assert.match(calls[0].sql, /ON DUPLICATE KEY UPDATE/u);
  assert.doesNotMatch(calls[0].sql, /UPDATE company_profile SET company_name|contact_submissions/u);
  assert.deepEqual(calls[0].values, [8, 125, 44, 9]);
});

test('invalid statistics are rejected before database writes', async () => {
  let queryCount = 0;
  const handlers = createHomepageStatisticsHandlers({
    database: { async execute() { queryCount += 1; return [{ affectedRows: 1 }, []]; } },
  });
  for (const body of [
    { yearsInOperation: -1, projectsDelivered: 2, clientsSupported: 3 },
    { yearsInOperation: 1.25, projectsDelivered: 2, clientsSupported: 3 },
    { yearsInOperation: 1, projectsDelivered: 4294967296, clientsSupported: 3 },
    { yearsInOperation: 1, projectsDelivered: 2, clientsSupported: '3' },
  ]) {
    const res = makeResponse();
    await handlers.saveAdminHomepageStatistics({ body, admin: { id: 9 } }, res, (error) => { throw error; });
    assert.equal(res.statusCode, 400);
  }
  assert.equal(queryCount, 0);
});

test('admin statistics endpoints reject unauthenticated reads and writes', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const { port } = server.address();
  try {
    const getResponse = await fetch(`http://127.0.0.1:${port}/api/admin/homepage-statistics`);
    const putResponse = await fetch(`http://127.0.0.1:${port}/api/admin/homepage-statistics`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ yearsInOperation: 1, projectsDelivered: 2, clientsSupported: 3 }),
    });
    assert.equal(getResponse.status, 401);
    assert.equal(putResponse.status, 401);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test('statistics writes still require CSRF verification', () => {
  const res = makeResponse();
  let nextCalled = false;
  requireCsrf({ get: () => undefined, session: { csrfToken: 'expected' } }, res, () => { nextCalled = true; });
  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});
