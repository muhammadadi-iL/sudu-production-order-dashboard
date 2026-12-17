/**
 * Vercel serverless entry for the Express API (same origin as the SPA).
 * SQLite lives under /tmp — fine for the demo; cold starts re-seed if empty.
 */
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
process.env.DB_PATH = process.env.DB_PATH || '/tmp/sudu-orders.db';
process.env.FRONTEND_DIST = process.env.FRONTEND_DIST || '/var/task/.no-spa';
process.env.CORS_ORIGIN =
  process.env.CORS_ORIGIN ||
  'https://sudu-production-order-dashboard.vercel.app,https://sudu-production-order-dashboard-adilm0616-2122.vercel.app,https://sudu-production-order-dashboard-git-develop-adilm0616-2122.vercel.app,http://localhost:5173';
if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev-only-secret-change-me') {
  process.env.JWT_SECRET = process.env.JWT_SECRET_FALLBACK || 'sudu-vercel-demo-jwt-secret-change-me';
}

const { openDatabase } = require('../backend/src/db/connection');
const { createApp } = require('../backend/src/app');
const { ensureSeed } = require('../backend/db/ensureSeed');
const config = require('../backend/src/config');

const db = openDatabase(process.env.DB_PATH);
ensureSeed(db);
module.exports = createApp({ db, config });
