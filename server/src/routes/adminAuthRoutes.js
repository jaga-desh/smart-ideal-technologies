import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createCsrfToken,
  getAdminSession,
  loginAdmin,
  logoutAdmin,
} from '../controllers/adminAuthController.js';
import { adminSessionClearCookieOptions, adminSessionCookieName } from '../config/adminSession.js';
import { requireAdmin, requireCsrf } from '../middleware/adminSecurity.js';
import {
  deleteContactSubmission,
  listContactSubmissions,
} from '../controllers/adminContactSubmissionController.js';
import {
  getAdminBusinessHours,
  getAdminCompanyProfile,
  saveAdminBusinessHours,
  saveAdminCompanyProfile,
} from '../controllers/companyProfileController.js';
import {
  getAdminHomepageStatistics,
  saveAdminHomepageStatistics,
} from '../controllers/homepageStatisticsController.js';

const router = Router();

export const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again later.' },
});

router.get('/auth/csrf', createCsrfToken);
router.get('/auth/session', getAdminSession);
router.post('/auth/login', adminLoginLimiter, requireCsrf, loginAdmin);
router.post('/auth/logout', requireAdmin, requireCsrf, (req, res, next) => {
  req.adminSessionCookieName = adminSessionCookieName;
  req.adminSessionCookieOptions = adminSessionClearCookieOptions;
  return logoutAdmin(req, res, next);
});
router.get('/company-profile', requireAdmin, getAdminCompanyProfile);
router.put('/company-profile', requireAdmin, requireCsrf, saveAdminCompanyProfile);
router.get('/business-hours', requireAdmin, getAdminBusinessHours);
router.put('/business-hours', requireAdmin, requireCsrf, saveAdminBusinessHours);
router.get('/homepage-statistics', requireAdmin, getAdminHomepageStatistics);
router.put('/homepage-statistics', requireAdmin, requireCsrf, saveAdminHomepageStatistics);
router.get('/contact-submissions', requireAdmin, listContactSubmissions);
router.delete('/contact-submissions/:id', requireAdmin, requireCsrf, deleteContactSubmission);

export default router;
