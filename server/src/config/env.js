import 'dotenv/config';
import { X509Certificate } from 'node:crypto';
import fs from 'node:fs';
import tls from 'node:tls';

function requiredString(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Required environment variable ${name} is missing.`);
  return value;
}

function requiredSecret(name) {
  const value = process.env[name];
  if (!value?.trim()) throw new Error(`Required environment variable ${name} is missing.`);
  return value;
}

function integerValue(name, fallback, min, max) {
  const suppliedValue = process.env[name]?.trim();
  if (!suppliedValue && fallback === undefined) {
    throw new Error(`Required environment variable ${name} is missing.`);
  }
  const rawValue = suppliedValue || String(fallback);
  if (!/^\d+$/.test(rawValue)) throw new Error(`Environment variable ${name} must be an integer.`);
  const value = Number(rawValue);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`Environment variable ${name} is outside the allowed range.`);
  }
  return value;
}

function requiredOrigin(name, { httpsOnly = false } = {}) {
  const value = requiredString(name);
  let origin;
  try {
    origin = new URL(value);
  } catch {
    throw new Error(`Environment variable ${name} must be a single ${httpsOnly ? 'HTTPS' : 'HTTP or HTTPS'} origin.`);
  }

  const isAllowedProtocol = httpsOnly
    ? origin.protocol === 'https:'
    : origin.protocol === 'http:' || origin.protocol === 'https:';
  if (!isAllowedProtocol || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) {
    throw new Error(`Environment variable ${name} must be a single ${httpsOnly ? 'HTTPS' : 'HTTP or HTTPS'} origin.`);
  }
  return origin.origin;
}

const isProduction = process.env.NODE_ENV === 'production';
const databaseUser = requiredString('DB_USER');
if (databaseUser.toLowerCase() === 'root') {
  throw new Error('DB_USER must be a least-privilege application account; root is not allowed.');
}

const databaseSslCa = process.env.DB_SSL_CA?.trim() || '';
if (isProduction && !databaseSslCa) {
  throw new Error('Required environment variable DB_SSL_CA is missing in production.');
}
if (databaseSslCa) {
  try {
    if (!fs.statSync(databaseSslCa).isFile()) throw new Error('Not a file.');
    const certificateBundle = fs.readFileSync(databaseSslCa);
    if (certificateBundle.length === 0) throw new Error('Empty certificate bundle.');
    const pemCertificates = certificateBundle.toString('utf8').match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g) ?? [];
    if (pemCertificates.length === 0) throw new Error('No PEM certificates found.');
    for (const pemCertificate of pemCertificates) {
      if (!new X509Certificate(pemCertificate).ca) throw new Error('A PEM certificate is not a CA.');
    }
    tls.createSecureContext({ ca: certificateBundle });
  } catch {
    throw new Error('DB_SSL_CA must point to a readable file containing valid PEM CA certificate(s).');
  }
}

const adminSessionSecret = requiredSecret('ADMIN_SESSION_SECRET');
if (Buffer.byteLength(adminSessionSecret, 'utf8') < 32) {
  throw new Error('ADMIN_SESSION_SECRET must contain at least 32 bytes.');
}

export const env = Object.freeze({
  port: integerValue('PORT', 4000, 1, 65535),
  clientOrigin: requiredOrigin('CLIENT_ORIGIN', { httpsOnly: isProduction }),
  adminSessionSecret,
  isProduction,
  database: Object.freeze({
    host: requiredString('DB_HOST'),
    port: integerValue('DB_PORT', undefined, 1, 65535),
    user: databaseUser,
    password: requiredSecret('DB_PASSWORD'),
    name: requiredString('DB_NAME'),
    connectionLimit: integerValue('DB_CONNECTION_LIMIT', 10, 1, 100),
    sslCa: databaseSslCa,
  }),
});
