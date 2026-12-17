const { ValidationError } = require('../utils/errors');
const { isValidIsoDate, todayIso } = require('../utils/dates');
const { ORDER_STATUSES } = require('../services/orderStatus');

const MAX_PRODUCT_NAME_LENGTH = 120;
const MAX_QUANTITY = 1_000_000;

function assertNoErrors(errors) {
  if (errors.length > 0) throw new ValidationError(errors);
}

/** Validates and normalises a create-order payload. Returns clean values or throws ValidationError. */
function validateCreateOrder(body, { now = new Date() } = {}) {
  const errors = [];
  const input = body && typeof body === 'object' ? body : {};

  const productName = typeof input.productName === 'string' ? input.productName.trim() : '';
  if (!productName) {
    errors.push({ field: 'productName', message: 'productName is required' });
  } else if (productName.length > MAX_PRODUCT_NAME_LENGTH) {
    errors.push({ field: 'productName', message: `productName must be at most ${MAX_PRODUCT_NAME_LENGTH} characters` });
  }

  // Accept whole-number strings (common from form encodings / manual API calls) then re-validate.
  let quantity = input.quantity;
  if (typeof quantity === 'string' && /^-?\d+$/.test(quantity.trim())) {
    quantity = Number(quantity.trim());
  }
  if (typeof quantity !== 'number' || !Number.isInteger(quantity)) {
    errors.push({ field: 'quantity', message: 'quantity must be a whole number' });
  } else if (quantity <= 0) {
    errors.push({ field: 'quantity', message: 'quantity must be greater than 0' });
  } else if (quantity > MAX_QUANTITY) {
    errors.push({ field: 'quantity', message: `quantity must be at most ${MAX_QUANTITY}` });
  }

  const dueDate = input.dueDate;
  if (!isValidIsoDate(dueDate)) {
    errors.push({ field: 'dueDate', message: 'dueDate must be a valid date in YYYY-MM-DD format' });
  } else if (dueDate < todayIso(now)) {
    errors.push({ field: 'dueDate', message: 'dueDate cannot be in the past' });
  }

  assertNoErrors(errors);
  return { productName, quantity, dueDate };
}

function validateStatusUpdate(body) {
  const status = body && typeof body === 'object' ? body.status : undefined;
  if (!ORDER_STATUSES.includes(status)) {
    throw new ValidationError([
      { field: 'status', message: `status must be one of: ${ORDER_STATUSES.join(', ')}` },
    ]);
  }
  return { status };
}

function validateOrderId(raw) {
  if (!/^\d+$/.test(String(raw)) || !Number.isSafeInteger(Number(raw)) || Number(raw) < 1) {
    throw new ValidationError([{ field: 'id', message: 'id must be a positive integer' }]);
  }
  return Number(raw);
}

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 25;
const SORT_FIELDS = { dueDate: 'due_date', id: 'id', quantity: 'quantity' };

function parseDueBound(value, field, errors) {
  if (value === undefined || value === '') return undefined;
  if (!isValidIsoDate(value)) {
    errors.push({ field, message: `${field} must be a valid date in YYYY-MM-DD format` });
    return undefined;
  }
  return value;
}

function validateListQuery(query = {}) {
  const errors = [];
  const parsePositiveInt = (value, field, fallback, max = Infinity) => {
    if (value === undefined) return fallback;
    if (!/^\d+$/.test(String(value)) || Number(value) < 1 || Number(value) > max) {
      errors.push({ field, message: `${field} must be an integer between 1 and ${max === Infinity ? 'infinity' : max}` });
      return fallback;
    }
    return Number(value);
  };

  const page = parsePositiveInt(query.page, 'page', 1);
  const pageSize = parsePositiveInt(query.pageSize, 'pageSize', DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);

  let status;
  if (query.status !== undefined) {
    if (!ORDER_STATUSES.includes(query.status)) {
      errors.push({ field: 'status', message: `status must be one of: ${ORDER_STATUSES.join(', ')}` });
    } else {
      status = query.status;
    }
  }

  const sortBy = query.sortBy === undefined ? 'dueDate' : query.sortBy;
  if (!Object.hasOwn(SORT_FIELDS, sortBy)) {
    errors.push({ field: 'sortBy', message: `sortBy must be one of: ${Object.keys(SORT_FIELDS).join(', ')}` });
  }
  const direction = (query.direction || 'asc').toLowerCase();
  if (!['asc', 'desc'].includes(direction)) {
    errors.push({ field: 'direction', message: 'direction must be asc or desc' });
  }

  const dueFrom = parseDueBound(query.dueFrom, 'dueFrom', errors);
  const dueTo = parseDueBound(query.dueTo, 'dueTo', errors);
  if (dueFrom && dueTo && dueFrom > dueTo) {
    errors.push({ field: 'dueFrom', message: 'dueFrom must be on or before dueTo' });
  }

  assertNoErrors(errors);
  return { page, pageSize, status, dueFrom, dueTo, sortColumn: SORT_FIELDS[sortBy], direction };
}

module.exports = { validateCreateOrder, validateStatusUpdate, validateOrderId, validateListQuery };
