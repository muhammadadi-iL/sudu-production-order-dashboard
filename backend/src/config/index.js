const fs = require('node:fs');
const path = require('node:path');

/** Load KEY=VALUE pairs from a .env file without overriding real environment variables. */
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

const backendRoot = path.join(__dirname, '..', '..');
const projectRoot = path.join(backendRoot, '..');
loadEnvFile(path.join(projectRoot, '.env'));
loadEnvFile(path.join(backendRoot, '.env'));

const isProduction = process.env.NODE_ENV === 'production';

const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3001,
  dbPath: process.env.DB_PATH || path.join(backendRoot, 'data', 'orders.db'),
  frontendDist: process.env.FRONTEND_DIST || path.join(projectRoot, 'frontend', 'dist'),
  // In single-process mode the SPA and API share an origin; reflect any Origin in that case via '*'-like open CORS only when explicitly set.
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  auth: {
    enabled: process.env.AUTH_ENABLED !== 'false',
    jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
    demoUser: {
      username: process.env.DEMO_USERNAME || 'manager',
      password: process.env.DEMO_PASSWORD || 'manager123',
    },
  },
  isProduction,
};

if (isProduction && config.auth.enabled && config.auth.jwtSecret === 'dev-only-secret-change-me') {
  throw new Error('JWT_SECRET must be set when NODE_ENV=production and auth is enabled');
}

module.exports = config;
