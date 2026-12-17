/**
 * Data-access layer: the only module that knows SQL. Swapping SQLite for PostgreSQL means
 * re-implementing this class; services and routes stay untouched (Dependency Inversion).
 */
class OrderRepository {
  constructor(db) {
    this.db = db;
    this.statements = {
      insert: db.prepare(
        'INSERT INTO production_orders (product_name, quantity, due_date) VALUES (@productName, @quantity, @dueDate)',
      ),
      findById: db.prepare('SELECT * FROM production_orders WHERE id = ?'),
      updateStatus: db.prepare(
        "UPDATE production_orders SET status = @status, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = @id",
      ),
    };
  }

  create({ productName, quantity, dueDate }) {
    const { lastInsertRowid } = this.statements.insert.run({ productName, quantity, dueDate });
    return this.findById(Number(lastInsertRowid));
  }

  findById(id) {
    return this.statements.findById.get(id);
  }

  /** Builds a parameterised WHERE clause from optional status and due-date range filters. */
  static buildWhere({ status, dueFrom, dueTo } = {}) {
    const clauses = [];
    const params = {};
    if (status) {
      clauses.push('status = @status');
      params.status = status;
    }
    if (dueFrom) {
      clauses.push('due_date >= @dueFrom');
      params.dueFrom = dueFrom;
    }
    if (dueTo) {
      clauses.push('due_date <= @dueTo');
      params.dueTo = dueTo;
    }
    return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
  }

  /** Paginated, optionally filtered list. Sort column comes from a whitelist (never user input). */
  list({ page, pageSize, status, dueFrom, dueTo, sortColumn, direction }) {
    const { where, params } = OrderRepository.buildWhere({ status, dueFrom, dueTo });
    const dir = direction === 'desc' ? 'DESC' : 'ASC';
    // When browsing the full list by due date, keep Completed work at the bottom so managers
    // see actionable orders first (still respects an explicit status filter).
    const completedLast =
      !status && sortColumn === 'due_date' ? `CASE status WHEN 'Completed' THEN 1 ELSE 0 END ASC,` : '';

    const rows = this.db
      .prepare(
        `SELECT * FROM production_orders ${where} ORDER BY ${completedLast} ${sortColumn} ${dir}, id ${dir} LIMIT @limit OFFSET @offset`,
      )
      .all({ ...params, limit: pageSize, offset: (page - 1) * pageSize });
    const { total } = this.db
      .prepare(`SELECT COUNT(*) AS total FROM production_orders ${where}`)
      .get(params);

    return { rows, total };
  }

  /** Per-status counts, honouring the due-date range but not the status filter itself. */
  countByStatus({ dueFrom, dueTo } = {}) {
    const { where, params } = OrderRepository.buildWhere({ dueFrom, dueTo });
    return this.db
      .prepare(`SELECT status, COUNT(*) AS count FROM production_orders ${where} GROUP BY status`)
      .all(params);
  }

  updateStatus(id, status) {
    this.statements.updateStatus.run({ id, status });
    return this.findById(id);
  }
}

module.exports = { OrderRepository };
