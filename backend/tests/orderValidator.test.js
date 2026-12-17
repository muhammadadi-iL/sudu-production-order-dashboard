const {
  validateCreateOrder,
  validateStatusUpdate,
  validateOrderId,
  validateListQuery,
} = require('../src/validators/orderValidator');
const { ValidationError } = require('../src/utils/errors');
const { FIXED_NOW } = require('./helpers');

const valid = { productName: '  Gearbox GB-1 ', quantity: 10, dueDate: '2026-12-31' };

describe('validateCreateOrder', () => {
  it('accepts a valid payload and trims the product name', () => {
    expect(validateCreateOrder(valid, { now: FIXED_NOW })).toEqual({
      productName: 'Gearbox GB-1',
      quantity: 10,
      dueDate: '2026-12-31',
    });
  });

  it.each([
    ['zero quantity', { quantity: 0 }, 'quantity'],
    ['negative quantity', { quantity: -5 }, 'quantity'],
    ['fractional quantity', { quantity: 1.5 }, 'quantity'],
    ['quantity as decimal string', { quantity: '10.5' }, 'quantity'],
    ['blank product name', { productName: '   ' }, 'productName'],
    ['impossible calendar date', { dueDate: '2026-02-30' }, 'dueDate'],
    ['wrong date format', { dueDate: '31/12/2026' }, 'dueDate'],
    ['date in the past', { dueDate: '2026-12-16' }, 'dueDate'],
  ])('rejects %s', (_label, override, field) => {
    try {
      validateCreateOrder({ ...valid, ...override }, { now: FIXED_NOW });
      throw new Error('expected ValidationError');
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect(err.details.map((d) => d.field)).toContain(field);
    }
  });

  it('accepts today as a due date', () => {
    expect(() => validateCreateOrder({ ...valid, dueDate: '2026-12-17' }, { now: FIXED_NOW })).not.toThrow();
  });

  it('coerces whole-number quantity strings', () => {
    expect(validateCreateOrder({ ...valid, quantity: '42' }, { now: FIXED_NOW }).quantity).toBe(42);
  });

  it('reports every invalid field at once', () => {
    expect.assertions(1);
    try {
      validateCreateOrder({}, { now: FIXED_NOW });
    } catch (err) {
      expect(err.details).toHaveLength(3);
    }
  });
});

describe('validateStatusUpdate / validateOrderId / validateListQuery', () => {
  it('rejects unknown statuses', () => {
    expect(() => validateStatusUpdate({ status: 'Shipped' })).toThrow(ValidationError);
  });

  it('accepts a known status', () => {
    expect(validateStatusUpdate({ status: 'In Progress' })).toEqual({ status: 'In Progress' });
  });

  it('rejects non-numeric ids', () => {
    expect(() => validateOrderId('abc')).toThrow(ValidationError);
    expect(() => validateOrderId('0')).toThrow(ValidationError);
    expect(() => validateOrderId('999999999999999999999')).toThrow(ValidationError);
    expect(validateOrderId('42')).toBe(42);
  });

  it('applies defaults and whitelists sort columns', () => {
    expect(validateListQuery({})).toMatchObject({ page: 1, pageSize: 25, sortColumn: 'due_date', direction: 'asc' });
    expect(() => validateListQuery({ sortBy: 'status; DROP TABLE production_orders' })).toThrow(ValidationError);
    expect(() => validateListQuery({ pageSize: '1000' })).toThrow(ValidationError);
  });
});
