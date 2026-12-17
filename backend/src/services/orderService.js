const { NotFoundError, ConflictError } = require('../utils/errors');
const { canTransition, ORDER_STATUSES } = require('./orderStatus');
const { computePriorityScore, priorityLabel } = require('./priorityScore');

const formatOrderCode = (id) => `PO-${String(id).padStart(4, '0')}`;

/** Maps a DB row to the public API representation. */
function toDto(row, now) {
  const priorityScore = computePriorityScore(
    { quantity: row.quantity, dueDate: row.due_date, status: row.status },
    now,
  );
  return {
    id: row.id,
    orderId: formatOrderCode(row.id),
    productName: row.product_name,
    quantity: row.quantity,
    status: row.status,
    dueDate: row.due_date,
    priorityScore,
    priorityLabel: priorityLabel(priorityScore),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Business rules for production orders. Framework-agnostic: takes a repository and a clock. */
class OrderService {
  constructor(repository, { clock = () => new Date() } = {}) {
    this.repository = repository;
    this.clock = clock;
  }

  list(query) {
    const { rows, total } = this.repository.list(query);
    const now = this.clock();
    const summary = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
    for (const { status, count } of this.repository.countByStatus(query)) summary[status] = count;

    return {
      data: rows.map((row) => toDto(row, now)),
      meta: {
        total,
        page: query.page,
        pageSize: query.pageSize,
        dueFrom: query.dueFrom ?? null,
        dueTo: query.dueTo ?? null,
        totalPages: Math.max(Math.ceil(total / query.pageSize), 1),
        summary,
      },
    };
  }

  create(input) {
    return toDto(this.repository.create(input), this.clock());
  }

  updateStatus(id, status) {
    const existing = this.repository.findById(id);
    if (!existing) throw new NotFoundError(`Order ${id} not found`);

    if (existing.status === status) return toDto(existing, this.clock());
    if (!canTransition(existing.status, status)) {
      throw new ConflictError(`Cannot change order status from "${existing.status}" to "${status}"`);
    }
    return toDto(this.repository.updateStatus(id, status), this.clock());
  }
}

module.exports = { OrderService, toDto, formatOrderCode };
