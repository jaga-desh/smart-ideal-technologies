import { z } from 'zod';

function isCalendarDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1000 || year > 9999) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

const optionalDate = z.preprocess(
  (value) => value === '' ? undefined : value,
  z.string().refine(isCalendarDate, 'Use a valid date in YYYY-MM-DD format.').optional(),
).optional();

export const adminContactSubmissionQuerySchema = z.object({
  q: z.preprocess(
    (value) => value === '' ? undefined : value,
    z.string()
      .trim()
      .max(100, 'Search must be 100 characters or fewer.')
      .refine((value) => !/[\u0000-\u001f\u007f]/u.test(value), 'Search contains unsupported characters.')
      .optional(),
  ).optional(),
  from: optionalDate,
  to: optionalDate,
  page: z.preprocess(
    (value) => value === undefined ? '1' : value,
    z.string().regex(/^\d{1,6}$/u, 'Page must be a positive number.')
      .transform(Number)
      .refine((value) => value >= 1 && value <= 100000, 'Page is outside the supported range.'),
  ),
}).strict().superRefine((value, context) => {
  if (value.from && value.to && value.from > value.to) {
    context.addIssue({
      code: 'custom',
      path: ['to'],
      message: 'End date must be on or after the start date.',
    });
  }
});

export const adminContactSubmissionIdSchema = z.string().refine((value) => {
  if (!/^\d{1,20}$/u.test(value)) return false;
  try {
    const id = BigInt(value);
    return id > 0n && id <= 18446744073709551615n;
  } catch {
    return false;
  }
}, 'Submission ID is invalid.');
