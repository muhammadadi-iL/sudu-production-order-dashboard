const express = require('express');
const {
  validateCreateOrder,
  validateStatusUpdate,
  validateOrderId,
  validateListQuery,
} = require('../validators/orderValidator');

function createOrdersRouter(orderService, { clock = () => new Date() } = {}) {
  const router = express.Router();

  router.get('/', (req, res) => {
    res.json(orderService.list(validateListQuery(req.query)));
  });

  router.post('/', (req, res) => {
    const input = validateCreateOrder(req.body, { now: clock() });
    const order = orderService.create(input);
    res.status(201).location(`/api/orders/${order.id}`).json(order);
  });

  router.patch('/:id', (req, res) => {
    const id = validateOrderId(req.params.id);
    const { status } = validateStatusUpdate(req.body);
    res.json(orderService.updateStatus(id, status));
  });

  return router;
}

module.exports = { createOrdersRouter };
