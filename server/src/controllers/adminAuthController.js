import argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import pool from '../config/database.js';
import { adminLoginSchema } from '../validators/adminAuthSchema.js';

const dummyHashPromise = argon2.hash(randomBytes(32).toString('hex'), {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
});

export function createCsrfToken(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const csrfToken = req.session.csrfToken ?? randomBytes(32).toString('base64url');
  req.session.csrfToken = csrfToken;
  return req.session.save((error) => {
    if (error) return next(error);
    return res.json({ csrfToken });
  });
}

export async function loginAdmin(req, res, next) {
  const parsed = adminLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: 'Enter a valid username and password.' });
  }

  try {
    const [rows] = await pool.execute(
      'SELECT id, username, password_hash, is_active FROM admin_users WHERE username = ? LIMIT 1',
      [parsed.data.username],
    );
    const account = rows[0];
    const hash = account?.password_hash ?? await dummyHashPromise;
    const passwordMatches = await argon2.verify(hash, parsed.data.password).catch(() => false);
    if (!account || !account.is_active || !passwordMatches) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    await pool.execute('UPDATE admin_users SET last_login_at = CURRENT_TIMESTAMP(3) WHERE id = ?', [account.id]);
    req.session.regenerate((regenerateError) => {
      if (regenerateError) return next(regenerateError);
      req.session.adminUserId = account.id;
      req.session.adminUsername = account.username;
      req.session.csrfToken = randomBytes(32).toString('base64url');
      return req.session.save((saveError) => {
        if (saveError) return next(saveError);
        res.set('Cache-Control', 'no-store');
        return res.json({
          admin: { username: account.username },
          csrfToken: req.session.csrfToken,
        });
      });
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminSession(req, res, next) {
  res.set('Cache-Control', 'no-store');
  if (!req.session?.adminUserId) return res.json({ authenticated: false });
  try {
    const [rows] = await pool.execute(
      'SELECT username FROM admin_users WHERE id = ? AND is_active = 1 LIMIT 1',
      [req.session.adminUserId],
    );
    if (!rows.length) {
      req.session.destroy(() => {});
      return res.json({ authenticated: false });
    }
    return res.json({
      authenticated: true,
      admin: { username: rows[0].username },
      csrfToken: req.session.csrfToken,
    });
  } catch (error) {
    return next(error);
  }
}

export function logoutAdmin(req, res, next) {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie(req.adminSessionCookieName, req.adminSessionCookieOptions);
    res.set('Cache-Control', 'no-store');
    return res.status(204).end();
  });
}
