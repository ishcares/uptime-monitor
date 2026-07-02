import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { runMigrations } from './db/migrations';
import targetsRouter from './routes/targets';
import { startScheduler } from './scheduler/pinger';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
}));
app.use(express.json()); // parse incoming JSON request bodies

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/targets', targetsRouter);

// Health check endpoint — useful for Docker health checks and load balancers
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Startup ──────────────────────────────────────────────────────────────────
async function main() {
  try {
    await runMigrations();      // create tables if they don't exist
    startScheduler(60_000);     // start pinging every 60s

    app.listen(PORT, () => {
      console.log(`🚀 Backend running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

main();
