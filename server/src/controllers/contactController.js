import pool from '../config/database.js';
import { contactSchema } from '../validators/contactSchema.js';

export async function createContactSubmission(req, res, next) {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Please check the form and try again.',
      errors: parsed.error.issues.map(({ path, message }) => ({ field: path[0], message })),
    });
  }

  try {
    const { name, email, company, service, message } = parsed.data;
    const [result] = await pool.execute(
      `INSERT INTO contact_submissions (name, email, company, service, message)
       VALUES (?, ?, ?, ?, ?)`,
      [name, email, company || null, service || null, message],
    );
    return res.status(201).json({
      message: 'Thanks for reaching out. We’ll be in touch soon.',
      id: result.insertId,
    });
  } catch (error) {
    return next(error);
  }
}
