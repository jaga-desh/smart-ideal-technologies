import { z } from 'zod';

export const adminLoginSchema = z.object({
  username: z.string().trim().min(1).max(80).regex(/^[a-zA-Z0-9._@-]+$/),
  password: z.string().min(1).max(256),
}).strict();
