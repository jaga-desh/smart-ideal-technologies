import fs from 'node:fs';
import mysql from 'mysql2/promise';
import { env } from './env.js';

const ssl = env.database.sslCa
  ? {
      ca: fs.readFileSync(env.database.sslCa),
      rejectUnauthorized: true,
      ...(env.isProduction ? { verifyIdentity: true } : {}),
    }
  : undefined;

const pool = mysql.createPool({
  host: env.database.host,
  port: env.database.port,
  user: env.database.user,
  password: env.database.password,
  database: env.database.name,
  waitForConnections: true,
  connectionLimit: env.database.connectionLimit,
  queueLimit: env.database.connectionLimit * 2,
  connectTimeout: 10000,
  charset: 'utf8mb4',
  ...(ssl ? { ssl } : {}),
});

export default pool;
