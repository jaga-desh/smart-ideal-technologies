import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  company: z.string().trim().max(150).optional().default(''),
  service: z.string().trim().max(100).optional().default(''),
  message: z.string().trim().min(10, 'Please add a little more detail to your message.').max(5000),
}).strict();
