const path = require('node:path');

const isProduction = process.env.NODE_ENV === 'production';

const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 3001,
  dbPath: process.env.DB_PATH || path.join(__dirname, '..', '..', 'data', 'orders.db'),
  frontendDist: process.env.FRONTEND_DIST || path.join(__dirname, '..', '..', '..', 'frontend', 'dist'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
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
