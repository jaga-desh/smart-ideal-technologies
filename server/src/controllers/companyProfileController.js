import pool from '../config/database.js';
import { businessHoursSchema, companyProfileSchema } from '../validators/companyProfileSchema.js';

const emptyProfile = Object.freeze({
  companyName: '',
  description: '',
  phone: '',
  email: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  region: '',
  postalCode: '',
  country: '',
  googleMapsEmbedUrl: '',
});

const weekdayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function mapProfile(row) {
  if (!row) return { ...emptyProfile };
  return {
    companyName: row.company_name ?? '',
    description: row.overview ?? '',
    phone: row.phone ?? '',
    email: row.email ?? '',
    addressLine1: row.address_line1 ?? '',
    addressLine2: row.address_line2 ?? '',
    city: row.city ?? '',
    region: row.region ?? '',
    postalCode: row.postal_code ?? '',
    country: row.country ?? '',
    googleMapsEmbedUrl: row.google_maps_embed_url ?? '',
  };
}

function mapBusinessHours(rows) {
  const byWeekday = new Map(rows.map((row) => [Number(row.weekday), row]));
  return weekdayNames.map((name, weekday) => {
    const row = byWeekday.get(weekday);
    if (!row) return { weekday, day: name, isClosed: null, opensAt: '', closesAt: '' };
    return {
      weekday,
      day: name,
      isClosed: Boolean(row.is_closed),
      opensAt: row.opens_at ? String(row.opens_at).slice(0, 5) : '',
      closesAt: row.closes_at ? String(row.closes_at).slice(0, 5) : '',
    };
  });
}

function sendValidationError(res, parsed, message) {
  return res.status(400).json({
    message,
    errors: parsed.error.issues.map(({ path, message: errorMessage }) => ({
      field: path.join('.'),
      message: errorMessage,
    })),
  });
}

export async function getAdminCompanyProfile(_req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT company_name, overview, phone, email, address_line1, address_line2,
              city, region, postal_code, country, google_maps_embed_url
       FROM company_profile WHERE id = 1 LIMIT 1`,
    );
    return res.json({ profile: mapProfile(rows[0]) });
  } catch (error) {
    return next(error);
  }
}

export async function getPublicCompanyProfile(_req, res, next) {
  try {
    const [[profileRows], [hoursRows]] = await Promise.all([
      pool.execute(
        `SELECT company_name, overview, phone, email, address_line1, address_line2,
                city, region, postal_code, country, google_maps_embed_url
         FROM company_profile WHERE id = 1 LIMIT 1`,
      ),
      pool.execute('SELECT weekday, is_closed, opens_at, closes_at FROM company_business_hours ORDER BY weekday'),
    ]);
    res.set('Cache-Control', 'no-store');
    return res.json({
      profile: mapProfile(profileRows[0]),
      profileConfigured: Boolean(profileRows[0]),
      businessHours: mapBusinessHours(hoursRows),
    });
  } catch (error) {
    return next(error);
  }
}

export async function saveAdminCompanyProfile(req, res, next) {
  const parsed = companyProfileSchema.safeParse(req.body);
  if (!parsed.success) return sendValidationError(res, parsed, 'Please review the company profile fields.');

  const profile = parsed.data;
  try {
    await pool.execute(
      `INSERT INTO company_profile (
         id, company_name, overview, phone, email, address_line1, address_line2,
         city, region, postal_code, country, google_maps_embed_url, updated_by
       ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         company_name = VALUES(company_name), overview = VALUES(overview),
         phone = VALUES(phone), email = VALUES(email),
         address_line1 = VALUES(address_line1), address_line2 = VALUES(address_line2),
         city = VALUES(city), region = VALUES(region), postal_code = VALUES(postal_code),
         country = VALUES(country), google_maps_embed_url = VALUES(google_maps_embed_url),
         updated_by = VALUES(updated_by)`,
      [
        profile.companyName,
        profile.description,
        profile.phone,
        profile.email,
        profile.addressLine1,
        profile.addressLine2,
        profile.city,
        profile.region,
        profile.postalCode,
        profile.country,
        profile.googleMapsEmbedUrl,
        req.admin.id,
      ],
    );
    return res.json({ message: 'Company profile saved.', profile: mapProfile({
      company_name: profile.companyName,
      overview: profile.description,
      phone: profile.phone,
      email: profile.email,
      address_line1: profile.addressLine1,
      address_line2: profile.addressLine2,
      city: profile.city,
      region: profile.region,
      postal_code: profile.postalCode,
      country: profile.country,
      google_maps_embed_url: profile.googleMapsEmbedUrl,
    }) });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminBusinessHours(_req, res, next) {
  try {
    const [rows] = await pool.execute(
      'SELECT weekday, is_closed, opens_at, closes_at FROM company_business_hours ORDER BY weekday',
    );
    return res.json({ businessHours: mapBusinessHours(rows) });
  } catch (error) {
    return next(error);
  }
}

export async function saveAdminBusinessHours(req, res, next) {
  const parsed = businessHoursSchema.safeParse(req.body);
  if (!parsed.success) return sendValidationError(res, parsed, 'Please provide valid hours for every day.');

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    for (const day of parsed.data.businessHours) {
      await connection.execute(
        `INSERT INTO company_business_hours (weekday, is_closed, opens_at, closes_at, updated_by)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE is_closed = VALUES(is_closed), opens_at = VALUES(opens_at),
           closes_at = VALUES(closes_at), updated_by = VALUES(updated_by)`,
        [day.weekday, day.isClosed ? 1 : 0, day.isClosed ? null : day.opensAt, day.isClosed ? null : day.closesAt, req.admin.id],
      );
    }
    await connection.commit();
    return res.json({ message: 'Business hours saved.' });
  } catch (error) {
    if (connection) await connection.rollback().catch(() => {});
    return next(error);
  } finally {
    connection?.release();
  }
}

export { emptyProfile, mapBusinessHours };
