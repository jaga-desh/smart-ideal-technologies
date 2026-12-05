import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import contactRoutes, { contactLimiter } from './routes/contactRoutes.js';
import adminAuthRoutes from './routes/adminAuthRoutes.js';
import { getPublicCompanyProfile } from './controllers/companyProfileController.js';
import { getPublicHomepageStatistics } from './controllers/homepageStatisticsController.js';
import { adminSessionMiddleware } from './config/adminSession.js';
import pool from './config/database.js';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.disable('x-powered-by');
// Render terminates public TLS and forwards requests through one trusted ingress hop.
// Keep forwarded headers untrusted locally and outside Render.
app.set('trust proxy', env.isProduction && process.env.RENDER === 'true' ? 1 : false);
app.use(helmet());
app.use(cors({
  origin: env.clientOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  maxAge: 600,
}));
app.get('/api/health', async (_req, res) => {
  let database = 'unavailable';
  try {
    await pool.query('SELECT 1');
    database = 'connected';
  } catch {
    // Report dependency status without exposing database details; the next health check can recover.
  }
  const healthy = database === 'connected';
  res.set('Cache-Control', 'no-store').status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    database,
  });
});
app.get('/api/company-profile', getPublicCompanyProfile);
app.get('/api/homepage-statistics', getPublicHomepageStatistics);

app.use('/api/contact', contactLimiter);
app.use(express.json({ limit: '20kb', strict: true }));
app.use('/api/admin', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
}, adminSessionMiddleware, adminAuthRoutes);
app.use('/api/contact', contactRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
