import mysql from 'mysql2/promise';
import { env } from '../src/config/env.js';

const localHosts = new Set(['localhost', '127.0.0.1', '::1']);

export async function createLocalAdminDatabaseConnection() {
  if (!localHosts.has(env.database.host.toLowerCase())) {
    throw new Error('Admin setup commands are restricted to a local MySQL server.');
  }

  const password = process.env.LOCAL_MYSQL_ROOT_PASSWORD;
  if (!password) {
    throw new Error('The local database administrator credential is not configured.');
  }

  return mysql.createConnection({
    host: env.database.host,
    port: env.database.port,
    user: 'root',
    password,
    database: env.database.name,
    // Public-key retrieval is limited to loopback-only administrative commands.
    allowPublicKeyRetrieval: true,
    connectTimeout: 10000,
    charset: 'utf8mb4',
  });
}
