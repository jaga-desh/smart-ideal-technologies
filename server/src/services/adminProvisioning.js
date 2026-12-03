import argon2 from 'argon2';
import { createLocalAdminDatabaseConnection } from '../../scripts/localAdminDatabase.js';

const usernamePattern = /^[a-zA-Z0-9._@-]{3,80}$/;

export async function provisionFirstAdmin({ username, password }) {
  const normalizedUsername = String(username ?? '').trim();
  if (!usernamePattern.test(normalizedUsername)) {
    throw new Error('Username must be 3 to 80 characters and use letters, numbers, dot, underscore, at, or hyphen.');
  }
  if (typeof password !== 'string' || password.length < 14 || password.length > 128) {
    throw new Error('Password must be between 14 and 128 characters.');
  }

  const connection = await createLocalAdminDatabaseConnection();
  let lockAcquired = false;
  try {
    const [[lock]] = await connection.query("SELECT GET_LOCK('sit_admin_first_provision', 10) AS acquired");
    lockAcquired = Number(lock.acquired) === 1;
    if (!lockAcquired) throw new Error('Could not acquire the administrator provisioning lock.');

    const [[existing]] = await connection.query('SELECT COUNT(*) AS total FROM admin_users');
    if (Number(existing.total) > 0) {
      throw new Error('An administrator already exists; first-account provisioning is closed.');
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    await connection.execute(
      'INSERT INTO admin_users (username, password_hash) VALUES (?, ?)',
      [normalizedUsername, passwordHash],
    );
    return { username: normalizedUsername };
  } finally {
    if (lockAcquired) {
      await connection.query("SELECT RELEASE_LOCK('sit_admin_first_provision')").catch(() => {});
    }
    await connection.end().catch(() => {});
  }
}
