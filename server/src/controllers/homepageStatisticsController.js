import pool from '../config/database.js';
import { homepageStatisticsSchema } from '../validators/homepageStatisticsSchema.js';

function mapStatistics(row) {
  return {
    yearsInOperation: row?.years_in_operation == null ? null : Number(row.years_in_operation),
    projectsDelivered: row?.projects_delivered == null ? null : Number(row.projects_delivered),
    clientsSupported: row?.clients_supported == null ? null : Number(row.clients_supported),
  };
}

function sendValidationError(res, parsed) {
  return res.status(400).json({
    message: 'Enter non-negative whole numbers for all three statistics.',
    errors: parsed.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })),
  });
}

export function createHomepageStatisticsHandlers({ database = pool } = {}) {
  async function getPublicHomepageStatistics(_req, res, next) {
    try {
      const [rows] = await database.execute(
        `SELECT years_in_operation, projects_delivered, clients_supported
         FROM company_profile WHERE id = 1 LIMIT 1`,
      );
      res.set('Cache-Control', 'no-store');
      return res.json({ statistics: mapStatistics(rows[0]) });
    } catch (error) {
      return next(error);
    }
  }

  async function getAdminHomepageStatistics(_req, res, next) {
    try {
      const [rows] = await database.execute(
        `SELECT years_in_operation, projects_delivered, clients_supported
         FROM company_profile WHERE id = 1 LIMIT 1`,
      );
      res.set('Cache-Control', 'private, no-store');
      return res.json({ statistics: mapStatistics(rows[0]) });
    } catch (error) {
      return next(error);
    }
  }

  async function saveAdminHomepageStatistics(req, res, next) {
    const parsed = homepageStatisticsSchema.safeParse(req.body);
    if (!parsed.success) return sendValidationError(res, parsed);

    const statistics = parsed.data;
    try {
      await database.execute(
        `INSERT INTO company_profile (
           id, years_in_operation, projects_delivered, clients_supported, updated_by
         ) VALUES (1, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           years_in_operation = VALUES(years_in_operation),
           projects_delivered = VALUES(projects_delivered),
           clients_supported = VALUES(clients_supported),
           updated_by = VALUES(updated_by)`,
        [
          statistics.yearsInOperation,
          statistics.projectsDelivered,
          statistics.clientsSupported,
          req.admin.id,
        ],
      );
      res.set('Cache-Control', 'private, no-store');
      return res.json({ message: 'Homepage statistics saved.', statistics });
    } catch (error) {
      return next(error);
    }
  }

  return { getPublicHomepageStatistics, getAdminHomepageStatistics, saveAdminHomepageStatistics };
}

const handlers = createHomepageStatisticsHandlers();
export const getPublicHomepageStatistics = handlers.getPublicHomepageStatistics;
export const getAdminHomepageStatistics = handlers.getAdminHomepageStatistics;
export const saveAdminHomepageStatistics = handlers.saveAdminHomepageStatistics;
