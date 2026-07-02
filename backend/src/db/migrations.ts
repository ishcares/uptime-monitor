import pool from './client';

// This runs once on startup and creates the tables if they don't already exist.
// "IF NOT EXISTS" makes this idempotent — safe to run every time the server starts.
// This is a simple alternative to a full migration framework (like Flyway or Knex migrations).
export async function runMigrations(): Promise<void> {
  console.log('🔄 Running database migrations...');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS targets (
      id          SERIAL PRIMARY KEY,
      url         TEXT NOT NULL UNIQUE,
      name        TEXT NOT NULL,
      is_active   BOOLEAN NOT NULL DEFAULT true,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ping_logs (
      id                SERIAL PRIMARY KEY,
      target_id         INTEGER NOT NULL REFERENCES targets(id) ON DELETE CASCADE,
      status_code       INTEGER,                  -- nullable: null if no HTTP response
      response_time_ms  INTEGER NOT NULL,
      is_up             BOOLEAN NOT NULL,
      error_message     TEXT,                     -- nullable: null on success
      checked_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // Index on target_id so fetching logs per-target is fast.
  // Without this, Postgres does a full table scan across ALL logs every time.
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_ping_logs_target_id
    ON ping_logs(target_id)
  `);

  // Index for fetching the *latest* log per target efficiently
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_ping_logs_checked_at
    ON ping_logs(target_id, checked_at DESC)
  `);

  console.log('✅ Migrations complete');
}
