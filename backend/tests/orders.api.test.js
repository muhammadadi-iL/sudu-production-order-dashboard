const request = require('supertest');
const { buildTestApp } = require('./helpers');

const payload = { productName: 'Hydraulic Pump HP-1', quantity: 25, dueDate: '2026-12-30' };

describe('Orders API', () => {
  let app;
  let db;

  beforeEach(() => {
    ({ app, db } = buildTestApp());
  });
  afterEach(() => db.close());

  describe('POST /api/orders', () => {
    it('creates an order with Pending status and a priority score', async () => {
      const res = await request(app).post('/api/orders').send(payload).expect(201);

      expect(res.body).toMatchObject({
        id: 1,
        orderId: 'PO-0001',
        productName: 'Hydraulic Pump HP-1',
        quantity: 25,
        status: 'Pending',
        dueDate: '2026-12-30',
      });
      expect(res.body.priorityScore).toBeGreaterThan(0);
      expect(res.headers.location).toBe('/api/orders/1');
    });

    it('returns 400 with field details for invalid input', async () => {
      const res = await request(app)
        .post('/api/orders')
        .send({ productName: '', quantity: -3, dueDate: 'tomorrow' })
        .expect(400);

      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details.map((d) => d.field).sort()).toEqual(['dueDate', 'productName', 'quantity']);
    });

    it('returns 400 for malformed JSON', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set('Content-Type', 'application/json')
        .send('{"productName": ')
        .expect(400);
      expect(res.body.error.code).toBe('INVALID_JSON');
    });

    it('is not vulnerable to SQL injection through text fields', async () => {
      await request(app).post('/api/orders').send({ ...payload, productName: "x'); DROP TABLE production_orders;--" }).expect(201);
      const res = await request(app).get('/api/orders').expect(200);
      expect(res.body.meta.total).toBe(1);
    });

    it('accepts whole-number quantity strings', async () => {
      const res = await request(app)
        .post('/api/orders')
        .send({ ...payload, quantity: '25' })
        .expect(201);
      expect(res.body.quantity).toBe(25);
    });
  });

  describe('GET /api/orders', () => {
    it('lists orders with pagination meta and status summary', async () => {
      for (let i = 0; i < 3; i += 1) {
        await request(app).post('/api/orders').send({ ...payload, productName: `Item ${i}` }).expect(201);
      }
      await request(app).patch('/api/orders/1').send({ status: 'In Progress' }).expect(200);

      const res = await request(app).get('/api/orders?pageSize=2&page=2').expect(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.meta).toMatchObject({
        total: 3,
        page: 2,
        pageSize: 2,
        totalPages: 2,
        summary: { Pending: 2, 'In Progress': 1, Completed: 0 },
      });
    });

    it('filters by status', async () => {
      await request(app).post('/api/orders').send(payload);
      await request(app).post('/api/orders').send(payload);
      await request(app).patch('/api/orders/2').send({ status: 'In Progress' });

      const res = await request(app).get('/api/orders?status=In%20Progress').expect(200);
      expect(res.body.data.map((o) => o.id)).toEqual([2]);
    });

    it('lists open orders before completed when sorting by due date', async () => {
      await request(app).post('/api/orders').send({ ...payload, productName: 'Open soon', dueDate: '2026-12-20' });
      await request(app).post('/api/orders').send({ ...payload, productName: 'Done earlier', dueDate: '2026-12-18' });
      await request(app).patch('/api/orders/2').send({ status: 'In Progress' });
      await request(app).patch('/api/orders/2').send({ status: 'Completed' });

      const res = await request(app).get('/api/orders?sortBy=dueDate&direction=asc').expect(200);
      expect(res.body.data.map((o) => o.productName)).toEqual(['Open soon', 'Done earlier']);
    });

    it('filters by due date range and scopes the status summary to it', async () => {
      const mk = (productName, dueDate) => request(app).post('/api/orders').send({ ...payload, productName, dueDate });
      await mk('A', '2026-12-20');
      await mk('B', '2026-12-25');
      await mk('C', '2027-01-10');
      await request(app).patch('/api/orders/2').send({ status: 'In Progress' });

      const res = await request(app).get('/api/orders?dueFrom=2026-12-21&dueTo=2027-01-31&sortBy=id').expect(200);
      expect(res.body.data.map((o) => o.productName)).toEqual(['B', 'C']);
      expect(res.body.meta).toMatchObject({
        total: 2,
        dueFrom: '2026-12-21',
        dueTo: '2027-01-31',
        summary: { Pending: 1, 'In Progress': 1, Completed: 0 },
      });

      const open = await request(app).get('/api/orders?dueTo=2026-12-20').expect(200);
      expect(open.body.data.map((o) => o.productName)).toEqual(['A']);
    });

    it('rejects invalid or inverted due date ranges', async () => {
      await request(app).get('/api/orders?dueFrom=2026-02-30').expect(400);
      await request(app).get('/api/orders?dueTo=soon').expect(400);
      const res = await request(app).get('/api/orders?dueFrom=2027-01-10&dueTo=2026-12-20').expect(400);
      expect(res.body.error.details[0].field).toBe('dueFrom');
    });

    it('rejects invalid query parameters', async () => {
      await request(app).get('/api/orders?status=Shipped').expect(400);
      await request(app).get('/api/orders?page=0').expect(400);
    });
  });

  describe('PATCH /api/orders/:id', () => {
    it('toggles Pending -> In Progress -> Pending', async () => {
      await request(app).post('/api/orders').send(payload);

      const forward = await request(app).patch('/api/orders/1').send({ status: 'In Progress' }).expect(200);
      expect(forward.body.status).toBe('In Progress');

      const back = await request(app).patch('/api/orders/1').send({ status: 'Pending' }).expect(200);
      expect(back.body.status).toBe('Pending');
    });

    it('returns 404 for unknown orders', async () => {
      const res = await request(app).patch('/api/orders/999').send({ status: 'In Progress' }).expect(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 400 for invalid status or id', async () => {
      await request(app).post('/api/orders').send(payload);
      await request(app).patch('/api/orders/1').send({ status: 'Shipped' }).expect(400);
      await request(app).patch('/api/orders/abc').send({ status: 'Pending' }).expect(400);
    });

    it('returns 409 for forbidden transitions and keeps Completed terminal', async () => {
      await request(app).post('/api/orders').send(payload);
      await request(app).patch('/api/orders/1').send({ status: 'Completed' }).expect(409);

      await request(app).patch('/api/orders/1').send({ status: 'In Progress' });
      await request(app).patch('/api/orders/1').send({ status: 'Completed' }).expect(200);
      await request(app).patch('/api/orders/1').send({ status: 'Pending' }).expect(409);
    });
  });

  it('returns a JSON 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/nope').expect(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
