import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// A "Pool" maintains multiple persistent DB connections.
// Why not a single connection? If two requests arrive simultaneously,
// one would have to wait. A pool hands each request its own connection
// from a pre-created set, then returns it when done.
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'uptime_monitor',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 10,              // maximum connections in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test the connection on startup so you know immediately if the DB is unreachable
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Failed to connect to PostgreSQL:', err.message);
    process.exit(1); // crash early — better than silent failure
  }
  console.log('✅ Connected to PostgreSQL');
  release(); // return this test connection back to the pool
});

export default pool;
