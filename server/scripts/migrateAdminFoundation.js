import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../src/config/database.js';
import { env } from '../src/config/env.js';
import { createLocalAdminDatabaseConnection } from './localAdminDatabase.js';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.resolve(scriptDirectory, '../../database/migrations/001_admin_foundation.sql');
const expectedTables = ['admin_users', 'company_profile', 'company_business_hours', 'admin_sessions'];

function quoteIdentifier(value) {
  return `\`${String(value).replaceAll('`', '``')}\``;
}

function quoteAccountPart(value) {
  return `'${String(value).replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
}

function mysqlAccount(account) {
  const separator = account.lastIndexOf('@');
  if (separator <= 0 || separator === account.length - 1) {
    throw new Error('Could not determine the application database account.');
  }
  return `${quoteAccountPart(account.slice(0, separator))}@${quoteAccountPart(account.slice(separator + 1))}`;
}

async function applyLeastPrivilegeGrants(adminConnection) {
  const [[accountRow]] = await pool.query('SELECT CURRENT_USER() AS application_account');
  const account = mysqlAccount(accountRow.application_account);
  const schema = quoteIdentifier(env.database.name);

  await adminConnection.query(
    `GRANT SELECT, UPDATE (last_login_at) ON ${schema}.${quoteIdentifier('admin_users')} TO ${account}`,
  );
  await adminConnection.query(
    `GRANT SELECT, INSERT, DELETE ON ${schema}.${quoteIdentifier('contact_submissions')} TO ${account}`,
  );
  await adminConnection.query(
    `GRANT SELECT, INSERT, UPDATE, DELETE ON ${schema}.${quoteIdentifier('admin_sessions')} TO ${account}`,
  );
  await adminConnection.query(
    `GRANT SELECT, INSERT, UPDATE ON ${schema}.${quoteIdentifier('company_profile')} TO ${account}`,
  );
  await adminConnection.query(
    `GRANT SELECT, INSERT, UPDATE ON ${schema}.${quoteIdentifier('company_business_hours')} TO ${account}`,
  );
}

async function main() {
  let adminConnection;
  try {
    const [beforeRows] = await pool.query(
      'SELECT COUNT(*) AS total FROM contact_submissions',
    );
    const contactCountBefore = Number(beforeRows[0].total);
    const migrationSql = await fs.readFile(migrationPath, 'utf8');
    const statements = migrationSql.split(';').map((statement) => statement.trim()).filter(Boolean);

    adminConnection = await createLocalAdminDatabaseConnection();
    await adminConnection.query("SET SESSION time_zone = '+00:00'");
    for (const statement of statements) await adminConnection.query(statement);
    await applyLeastPrivilegeGrants(adminConnection);

    const [tableRows] = await adminConnection.execute(
      `SELECT TABLE_NAME FROM information_schema.TABLES
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN (?, ?, ?, ?)`,
      [env.database.name, ...expectedTables],
    );
    const createdTables = new Set(tableRows.map((row) => row.TABLE_NAME));
    const missing = expectedTables.filter((table) => !createdTables.has(table));
    if (missing.length) throw new Error('Admin migration did not create all expected tables.');

    const [afterRows] = await pool.query('SELECT COUNT(*) AS total FROM contact_submissions');
    const contactCountAfter = Number(afterRows[0].total);
    if (contactCountBefore !== contactCountAfter) {
      throw new Error('Contact submission count changed during the additive migration.');
    }

    console.log(JSON.stringify({
      migration: '001_admin_foundation.sql',
      tablesPresent: expectedTables,
      applicationGrantsApplied: true,
      contactSubmissionCountUnchanged: true,
    }));
  } finally {
    if (adminConnection) await adminConnection.end().catch(() => {});
    await pool.end().catch(() => {});
  }
}

main().catch((error) => {
  const code = typeof error?.code === 'string' && /^[a-z0-9_]+$/i.test(error.code)
    ? error.code
    : 'MIGRATION_FAILED';
  console.error('[admin-migration] Failed.', { code });
  process.exitCode = 1;
});
