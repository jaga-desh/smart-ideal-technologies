import session from 'express-session';

function toMysqlUtcDate(value) {
  return new Date(value).toISOString().slice(0, 23).replace('T', ' ');
}

export class MySQLAdminSessionStore extends session.Store {
  constructor(pool, ttlMs) {
    super();
    this.pool = pool;
    this.ttlMs = ttlMs;
    this.cleanupTimer = setInterval(() => {
      this.pool.execute('DELETE FROM admin_sessions WHERE expires_at <= UTC_TIMESTAMP(3)')
        .catch(() => {});
    }, 60 * 60 * 1000);
    this.cleanupTimer.unref?.();
  }

  get(sessionId, callback) {
    this.pool.execute(
      `SELECT session_data FROM admin_sessions
       WHERE session_id = ? AND expires_at > UTC_TIMESTAMP(3) LIMIT 1`,
      [sessionId],
    ).then(([rows]) => {
      if (!rows.length) return callback(null, null);
      try {
        return callback(null, JSON.parse(rows[0].session_data));
      } catch {
        this.destroy(sessionId, () => callback(null, null));
      }
    }).catch(callback);
  }

  set(sessionId, sessionData, callback = () => {}) {
    const cookieExpiry = sessionData.cookie?.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(Date.now() + this.ttlMs);
    const expiresAt = toMysqlUtcDate(cookieExpiry);
    const serialized = JSON.stringify(sessionData);

    this.pool.execute(
      `INSERT INTO admin_sessions (session_id, expires_at, session_data)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE expires_at = VALUES(expires_at), session_data = VALUES(session_data)`,
      [sessionId, expiresAt, serialized],
    ).then(() => callback(null)).catch(callback);
  }

  touch(sessionId, sessionData, callback = () => {}) {
    const cookieExpiry = sessionData.cookie?.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(Date.now() + this.ttlMs);
    this.pool.execute(
      'UPDATE admin_sessions SET expires_at = ? WHERE session_id = ?',
      [toMysqlUtcDate(cookieExpiry), sessionId],
    ).then(() => callback(null)).catch(callback);
  }

  destroy(sessionId, callback = () => {}) {
    this.pool.execute('DELETE FROM admin_sessions WHERE session_id = ?', [sessionId])
      .then(() => callback(null)).catch(callback);
  }

  close() {
    clearInterval(this.cleanupTimer);
  }
}
