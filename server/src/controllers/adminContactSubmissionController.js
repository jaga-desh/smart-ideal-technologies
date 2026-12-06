import pool from '../config/database.js';
import {
  adminContactSubmissionIdSchema,
  adminContactSubmissionQuerySchema,
} from '../validators/adminContactSubmissionSchema.js';

const PAGE_SIZE = 25;

export function parseStoredContactMessage(rawMessage) {
  const message = typeof rawMessage === 'string' ? rawMessage : '';
  const match = /^Subject: ([^\r\n]*)\r?\nPhone: ([^\r\n]*)\r?\n\r?\n([\s\S]*)$/u.exec(message);
  if (!match) return { subject: '', phone: '', message };
  return { subject: match[1], phone: match[2], message: match[3] };
}

function mapSubmission(row) {
  const parsed = parseStoredContactMessage(row.message);
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    phone: parsed.phone,
    subject: parsed.subject || row.service || '',
    company: row.company ?? '',
    service: row.service ?? '',
    message: parsed.message,
    createdAt: row.created_at,
  };
}

function sendInvalidQuery(res, parsed) {
  return res.status(400).json({
    message: 'Please provide valid search and date filters.',
    errors: parsed.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
  });
}

export function createAdminContactSubmissionHandlers({ database = pool } = {}) {
  async function listContactSubmissions(req, res, next) {
    // This schema accepts only query-string filters. Keep Express request metadata
    // such as `path` out of the strict query object.
    const query = req.query ?? {};
    console.info(`[admin-submissions] query validation input ${JSON.stringify({
      objectType: query === null ? 'null' : Array.isArray(query) ? 'array' : typeof query,
      propertyNames: query !== null && typeof query === 'object' ? Object.keys(query) : [],
      isReqQuery: query === req.query,
    })}`);
    const parsed = adminContactSubmissionQuerySchema.safeParse(query);
    if (!parsed.success) return sendInvalidQuery(res, parsed);

    const { q, from, to, page } = parsed.data;
    const conditions = [];
    const values = [];
    if (q) {
      conditions.push("LOCATE(LOWER(?), LOWER(CONCAT_WS(' ', name, email, company, service, message))) > 0");
      values.push(q);
    }
    if (from) {
      conditions.push('created_at >= ?');
      values.push(`${from} 00:00:00`);
    }
    if (to) {
      conditions.push('created_at < DATE_ADD(?, INTERVAL 1 DAY)');
      values.push(`${to} 00:00:00`);
    }
    const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
    // PAGE_SIZE is server-controlled and page is a validated integer, so pagination
    // can be emitted as integer literals instead of prepared LIMIT/OFFSET binds.
    const offset = (page - 1) * PAGE_SIZE;

    try {
      const [[countRow], [rows]] = await Promise.all([
        database.execute(`SELECT COUNT(*) AS total FROM contact_submissions${where}`, values),
        database.execute(
          `SELECT CAST(id AS CHAR) AS id, name, email, company, service, message, created_at
           FROM contact_submissions${where}
           ORDER BY created_at DESC, id DESC
           LIMIT ${PAGE_SIZE} OFFSET ${offset}`,
          values,
        ),
      ]);
      const total = Number(countRow[0]?.total ?? 0);
      res.set('Cache-Control', 'private, no-store');
      return res.json({
        submissions: rows.map(mapSubmission),
        pagination: {
          page,
          pageSize: PAGE_SIZE,
          total,
          totalPages: Math.ceil(total / PAGE_SIZE),
        },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function deleteContactSubmission(req, res, next) {
    const parsed = adminContactSubmissionIdSchema.safeParse(req.params.id);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Submission ID is invalid.' });
    }

    try {
      const [result] = await database.execute(
        'DELETE FROM contact_submissions WHERE id = ?',
        [parsed.data],
      );
      if (result.affectedRows !== 1) {
        return res.status(404).json({ message: 'Submission was not found.' });
      }
      res.set('Cache-Control', 'private, no-store');
      return res.json({ message: 'Submission deleted.' });
    } catch (error) {
      return next(error);
    }
  }

  return { listContactSubmissions, deleteContactSubmission };
}

const handlers = createAdminContactSubmissionHandlers();
export const listContactSubmissions = handlers.listContactSubmissions;
export const deleteContactSubmission = handlers.deleteContactSubmission;
