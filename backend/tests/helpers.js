const { openDatabase } = require('../src/db/connection');
const { createApp } = require('../src/app');

const FIXED_NOW = new Date('2026-12-17T10:00:00Z');

const testConfig = (overrides = {}) => ({
  env: 'test',
  corsOrigin: '*',
  frontendDist: '/nonexistent',
  auth: {
    enabled: false,
    jwtSecret: 'test-secret',
    jwtExpiresIn: '1h',
    demoUser: { username: 'manager', password: 'manager123' },
  },
  ...overrides,
});

function buildTestApp(configOverrides) {
  const db = openDatabase(':memory:');
  const app = createApp({ db, config: testConfig(configOverrides), clock: () => FIXED_NOW });
  return { app, db };
}

module.exports = { FIXED_NOW, buildTestApp, testConfig };
