import { timingSafeEqual } from 'node:crypto';
import pool from '../config/database.js';
import { env } from '../config/env.js';

function isAllowedOrigin(req) {
  const origin = req.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).origin === env.clientOrigin;
  } catch {
    return false;
  }
}

export function requireCsrf(req, res, next) {
  const supplied = req.get('x-csrf-token');
  const expected = req.session?.csrfToken;
  if (!isAllowedOrigin(req) || typeof supplied !== 'string' || typeof expected !== 'string') {
    return res.status(403).json({ message: 'The request could not be verified.' });
  }

  const suppliedBytes = Buffer.from(supplied);
  const expectedBytes = Buffer.from(expected);
  if (suppliedBytes.length !== expectedBytes.length || !timingSafeEqual(suppliedBytes, expectedBytes)) {
    return res.status(403).json({ message: 'The request could not be verified.' });
  }
  return next();
}

export async function requireAdmin(req, res, next) {
  const adminId = req.session?.adminUserId;
  if (!adminId) return res.status(401).json({ message: 'Authentication is required.' });

  try {
    const [rows] = await pool.execute(
      'SELECT id, username FROM admin_users WHERE id = ? AND is_active = 1 LIMIT 1',
      [adminId],
    );
    if (!rows.length) {
      req.session.destroy(() => {});
      return res.status(401).json({ message: 'Authentication is required.' });
    }
    req.admin = { id: rows[0].id, username: rows[0].username };
    return next();
  } catch (error) {
    return next(error);
  }
}
