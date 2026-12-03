import { z } from 'zod';

function optionalText(maximum) {
  return z.string().trim().max(maximum).transform((value) => value || null);
}

function validGoogleMapsEmbed(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && ['google.com', 'www.google.com', 'maps.google.com'].includes(url.hostname)
      && url.pathname.startsWith('/maps/embed');
  } catch {
    return false;
  }
}

const businessHourSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  isClosed: z.boolean(),
  opensAt: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  closesAt: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
}).strict().superRefine((day, context) => {
  if (day.isClosed && (day.opensAt !== null || day.closesAt !== null)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['opensAt'], message: 'Closed days must not include opening times.' });
  }
  if (!day.isClosed && (!day.opensAt || !day.closesAt)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['opensAt'], message: 'Choose opening and closing times for open days.' });
  }
  if (!day.isClosed && day.opensAt && day.closesAt && day.opensAt >= day.closesAt) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['closesAt'], message: 'Closing time must be later than opening time.' });
  }
});

export const companyProfileSchema = z.object({
  companyName: z.string().trim().min(1, 'Company name is required.').max(150),
  description: optionalText(4000),
  phone: z.string().trim().max(30).refine((value) => {
    if (!value) return true;
    const digits = value.replace(/\D/g, '');
    return /^\+?[\d\s().-]+$/.test(value) && digits.length >= 7 && digits.length <= 15;
  }, 'Enter a valid phone number.').transform((value) => value || null),
  email: z.string().trim().max(254)
    .refine((value) => !value || z.string().email().safeParse(value).success, 'Enter a valid email address.')
    .transform((value) => value || null),
  addressLine1: optionalText(180),
  addressLine2: optionalText(180),
  city: optionalText(100),
  region: optionalText(100),
  postalCode: optionalText(24),
  country: optionalText(100),
  googleMapsEmbedUrl: z.string().trim().max(2048)
    .refine(validGoogleMapsEmbed, 'Use a valid HTTPS Google Maps embed URL.')
    .transform((value) => value || null),
}).strict();

export const businessHoursSchema = z.object({
  businessHours: z.array(businessHourSchema).length(7),
}).strict().superRefine(({ businessHours }, context) => {
  const weekdays = businessHours.map(({ weekday }) => weekday);
  if (new Set(weekdays).size !== 7 || ![0, 1, 2, 3, 4, 5, 6].every((day) => weekdays.includes(day))) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['businessHours'], message: 'Provide one entry for every day of the week.' });
  }
});
