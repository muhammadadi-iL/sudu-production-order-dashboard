const crypto = require('node:crypto');
const express = require('express');
const { signToken } = require('../middleware/auth');
const { ValidationError, UnauthorizedError } = require('../utils/errors');

const safeEqual = (a, b) => {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

function createAuthRouter(authConfig) {
  const router = express.Router();

  router.get('/config', (_req, res) => res.json({ authEnabled: authConfig.enabled }));

  router.post('/login', (req, res) => {
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      throw new ValidationError([{ field: 'credentials', message: 'username and password are required' }]);
    }
    const valid =
      safeEqual(username, authConfig.demoUser.username) && safeEqual(password, authConfig.demoUser.password);
    if (!valid) throw new UnauthorizedError('Invalid username or password');

    res.json({ token: signToken(username, authConfig), user: { username } });
  });

  return router;
}

module.exports = { createAuthRouter };
