import { Router, Request, Response } from 'express';
import pool from '../db/client';

const router = Router();

// ─── POST /api/targets ────────────────────────────────────────────────────────
// Register a new URL to monitor
router.post('/', async (req: Request, res: Response) => {
  const { url, name } = req.body;

  if (!url || !name) {
    return res.status(400).json({ error: 'url and name are required' });
  }

  // Validate URL format before inserting
  try {
    new URL(url);
  } catch {
    return res.status(400).json({ error: 'Invalid URL format' });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO targets (url, name) VALUES ($1, $2) RETURNING *`,
      [url.trim(), name.trim()]
    );
    return res.status(201).json(rows[0]);
  } catch (err: unknown) {
    // PostgreSQL unique constraint violation code
    if ((err as { code?: string }).code === '23505') {
      return res.status(409).json({ error: 'URL already registered' });
    }
    console.error('POST /targets error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── GET /api/targets ─────────────────────────────────────────────────────────
// List all targets with their latest ping status
// Uses a "DISTINCT ON" Postgres trick to get the latest log per target efficiently
router.get('/', async (_req: Request, res: Response) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        t.id,
        t.url,
        t.name,
        t.is_active,
        t.created_at,
        l.status_code       AS latest_status_code,
        l.response_time_ms  AS latest_response_time_ms,
        l.is_up             AS latest_is_up,
        l.checked_at        AS latest_checked_at,
        l.error_message     AS latest_error_message
      FROM targets t
      LEFT JOIN LATERAL (
        SELECT *
        FROM ping_logs
        WHERE target_id = t.id
        ORDER BY checked_at DESC
        LIMIT 1
      ) l ON true
      WHERE t.is_active = true
      ORDER BY t.created_at ASC
    `);
    return res.json(rows);
  } catch (err) {
    console.error('GET /targets error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── GET /api/targets/:id/logs ────────────────────────────────────────────────
// Historical ping logs for a specific target (last 100 entries)
router.get('/:id/logs', async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const { rows } = await pool.query(
      `SELECT * FROM ping_logs
       WHERE target_id = $1
       ORDER BY checked_at DESC
       LIMIT 100`,
      [id]
    );
    return res.json(rows);
  } catch (err) {
    console.error('GET /targets/:id/logs error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── DELETE /api/targets/:id ──────────────────────────────────────────────────
// Remove a target (cascades to delete its ping logs too, via FK constraint)
router.delete('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;

  try {
    const { rowCount } = await pool.query(
      `DELETE FROM targets WHERE id = $1`,
      [id]
    );
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Target not found' });
    }
    return res.status(204).send();
  } catch (err) {
    console.error('DELETE /targets/:id error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
