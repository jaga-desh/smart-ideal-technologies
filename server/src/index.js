import app from './app.js';
import pool from './config/database.js';
import { adminSessionStore } from './config/adminSession.js';
import { env } from './config/env.js';

function safeErrorCode(error) {
  return typeof error?.code === 'string' && /^[a-z0-9_]+$/i.test(error.code)
    ? error.code
    : 'UNKNOWN';
}

async function start() {
  try {
    await pool.query('SELECT 1');
  } catch (error) {
    console.error('[api] MySQL startup check failed.', { code: safeErrorCode(error) });
    await pool.end().catch(() => {});
    process.exitCode = 1;
    return;
  }

  const host = env.isProduction && process.env.RENDER === 'true' ? '0.0.0.0' : '127.0.0.1';
  const server = app.listen(env.port, host, () => {
    console.log(`Smart Ideal Technologies API listening on port ${env.port}`);
  });
  let shuttingDown = false;

  server.on('error', (error) => {
    console.error('[api] HTTP server error.', { code: safeErrorCode(error) });
    process.exitCode = 1;
  });

  function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    server.close(() => {
      pool.end().then(
        () => {
          adminSessionStore.close();
          console.log(`[api] Shutdown complete (${signal}).`);
        },
        () => {
          adminSessionStore.close();
          console.error('[api] Could not close the MySQL pool cleanly.');
          process.exitCode = 1;
        },
      );
    });
  }

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch(async (error) => {
  console.error('[api] Startup failed.', { code: safeErrorCode(error) });
  adminSessionStore.close();
  await pool.end().catch(() => {});
  process.exitCode = 1;
});
