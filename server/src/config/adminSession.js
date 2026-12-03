import session from 'express-session';
import { env } from './env.js';
import pool from './database.js';
import { MySQLAdminSessionStore } from './adminSessionStore.js';

export const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
export const adminSessionStore = new MySQLAdminSessionStore(pool, ADMIN_SESSION_TTL_MS);
export const adminSessionCookieName = env.isProduction ? '__Secure-sit-admin' : 'sit-admin';

export const adminSessionCookieOptions = Object.freeze({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'strict',
  path: '/api/admin',
  maxAge: ADMIN_SESSION_TTL_MS,
});

export const adminSessionClearCookieOptions = Object.freeze({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'strict',
  path: '/api/admin',
});

export const adminSessionMiddleware = session({
  name: adminSessionCookieName,
  secret: env.adminSessionSecret,
  store: adminSessionStore,
  resave: false,
  saveUninitialized: false,
  rolling: false,
  cookie: adminSessionCookieOptions,
});
