const request = require('supertest');
const { buildTestApp } = require('./helpers');

describe('JWT authentication', () => {
  let app;
  let db;

  beforeEach(() => {
    ({ app, db } = buildTestApp({
      auth: {
        enabled: true,
        jwtSecret: 'test-secret',
        jwtExpiresIn: '1h',
        demoUser: { username: 'manager', password: 'manager123' },
      },
    }));
  });
  afterEach(() => db.close());

  it('rejects requests without a token', async () => {
    const res = await request(app).get('/api/orders').expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects a bad token', async () => {
    await request(app).get('/api/orders').set('Authorization', 'Bearer nope').expect(401);
  });

  it('rejects wrong credentials', async () => {
    await request(app).post('/api/auth/login').send({ username: 'manager', password: 'wrong' }).expect(401);
  });

  it('issues a token that unlocks the orders API', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ username: 'manager', password: 'manager123' })
      .expect(200);

    await request(app).get('/api/orders').set('Authorization', `Bearer ${login.body.token}`).expect(200);
  });

  it('keeps the health check public', async () => {
    await request(app).get('/api/health').expect(200);
  });
});
