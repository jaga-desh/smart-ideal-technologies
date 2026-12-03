import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createContactSubmission } from '../controllers/contactController.js';

const router = Router();
export const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many messages were sent. Please try again later.' },
});

router.post('/', createContactSubmission);

export default router;
