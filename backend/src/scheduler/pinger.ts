import axios from 'axios';
import pool from '../db/client';
import { PingResult } from '../types';

// ─── Core ping function ───────────────────────────────────────────────────────
// Takes a URL string, fires an HTTP GET, and returns structured result data.
// Never throws — always returns a PingResult, even on failure.
async function pingUrl(url: string): Promise<PingResult> {
  const start = Date.now();

  // First: validate the URL is well-formed before even making a network call.
  // "new URL()" throws synchronously on malformed URLs like "htp://bad"
  try {
    new URL(url);
  } catch {
    return {
      status_code: null,
      response_time_ms: 0,
      is_up: false,
      error_message: 'MALFORMED_URL',
    };
  }

  try {
    const response = await axios.get(url, {
      timeout: 10000,           // 10s timeout — without this, hang forever on slow servers
      maxRedirects: 5,          // follow up to 5 redirects (handles 301/302 transparently)
      validateStatus: () => true, // KEY: don't throw on 4xx/5xx — we want the status code
    });

    const response_time_ms = Date.now() - start;

    return {
      status_code: response.status,
      response_time_ms,
      is_up: true,  // any HTTP response means the server is reachable
      error_message: null,
    };
  } catch (error: unknown) {
    const response_time_ms = Date.now() - start;

    // Axios wraps network errors with a .code property
    let error_message = 'UNKNOWN_ERROR';
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNABORTED') error_message = 'TIMEOUT';
      else if (error.code === 'ENOTFOUND') error_message = 'DNS_FAILURE';
      else if (error.code === 'ECONNREFUSED') error_message = 'CONNECTION_REFUSED';
      else error_message = error.code || error.message;
    }

    return {
      status_code: null,
      response_time_ms,
      is_up: false,
      error_message,
    };
  }
}

// ─── Save result to DB ────────────────────────────────────────────────────────
async function savePingResult(targetId: number, result: PingResult): Promise<void> {
  await pool.query(
    `INSERT INTO ping_logs (target_id, status_code, response_time_ms, is_up, error_message)
     VALUES ($1, $2, $3, $4, $5)`,
    [targetId, result.status_code, result.response_time_ms, result.is_up, result.error_message]
  );
}

// ─── The scheduler loop ───────────────────────────────────────────────────────
// Fetches all active targets, pings them all concurrently, saves results.
async function runPingCycle(): Promise<void> {
  console.log(`\n⏰ [${new Date().toISOString()}] Starting ping cycle...`);

  const { rows: targets } = await pool.query(
    `SELECT id, url, name FROM targets WHERE is_active = true`
  );

  if (targets.length === 0) {
    console.log('   No active targets to ping.');
    return;
  }

  // Promise.allSettled — unlike Promise.all, it won't short-circuit if one fails.
  // Each result is { status: 'fulfilled', value: ... } or { status: 'rejected', reason: ... }
  const results = await Promise.allSettled(
    targets.map(async (target: { id: number; url: string; name: string }) => {
      const result = await pingUrl(target.url);
      await savePingResult(target.id, result);

      const icon = result.is_up ? '✅' : '❌';
      console.log(`   ${icon} ${target.name} (${target.url}) — ${result.is_up ? result.status_code : result.error_message} in ${result.response_time_ms}ms`);
    })
  );

  const failed = results.filter(r => r.status === 'rejected').length;
  if (failed > 0) console.warn(`   ⚠️  ${failed} ping(s) failed unexpectedly`);

  console.log(`✅ Ping cycle complete (${targets.length} targets)`);
}

// ─── Start the scheduler ──────────────────────────────────────────────────────
// Called once from index.ts. Runs immediately, then every 60 seconds.
export function startScheduler(intervalMs: number = 60_000): void {
  console.log(`🚀 Scheduler started — pinging every ${intervalMs / 1000}s`);
  runPingCycle(); // run immediately on startup, don't wait 60s for first result
  setInterval(runPingCycle, intervalMs);
}
