const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { OrderRepository } = require('./repositories/orderRepository');
const { OrderService } = require('./services/orderService');
const { createOrdersRouter } = require('./routes/orders');
const { createAuthRouter } = require('./routes/auth');
const { requireAuth } = require('./middleware/auth');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

/**
 * App factory: all collaborators are injected, so tests can build an isolated app
 * (in-memory DB, fixed clock) without touching globals.
 */
function createApp({ db, config, clock = () => new Date() }) {
  const app = express();
  const orderService = new OrderService(new OrderRepository(db), { clock });

  app.disable('x-powered-by');
  // Helmet's default CSP enables upgrade-insecure-requests + HSTS, which breaks plain-HTTP
  // local/single-process deploys (`npm start`). Keep the useful headers; soften CSP for HTTP.
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'upgrade-insecure-requests': null,
        },
      },
      strictTransportSecurity: config.isProduction ? undefined : false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

  if (config.env !== 'test') {
    app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false }));
  }
  app.use('/api/auth', createAuthRouter(config.auth));
  app.use('/api/orders', requireAuth(config.auth), createOrdersRouter(orderService, { clock }));
  app.use('/api', notFoundHandler);

  // Serve the built SPA from the same origin in production (single deployable).
  if (fs.existsSync(path.join(config.frontendDist, 'index.html'))) {
    app.use(express.static(config.frontendDist));
    app.get('*', (_req, res) => res.sendFile(path.join(config.frontendDist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
