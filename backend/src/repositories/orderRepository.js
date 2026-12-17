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

  /** Paginated, optionally filtered list. Sort column comes from a whitelist (never user input). */
  list({ page, pageSize, status, sortColumn, direction }) {
    const where = status ? 'WHERE status = @status' : '';
    const dir = direction === 'desc' ? 'DESC' : 'ASC';
    const params = { status, limit: pageSize, offset: (page - 1) * pageSize };
    // When browsing the full list by due date, keep Completed work at the bottom so managers
    // see actionable orders first (still respects an explicit status filter).
    const completedLast =
      !status && sortColumn === 'due_date' ? `CASE status WHEN 'Completed' THEN 1 ELSE 0 END ASC,` : '';

    const rows = this.db
      .prepare(
        `SELECT * FROM production_orders ${where} ORDER BY ${completedLast} ${sortColumn} ${dir}, id ${dir} LIMIT @limit OFFSET @offset`,
      )
      .all(params);
    const { total } = this.db
      .prepare(`SELECT COUNT(*) AS total FROM production_orders ${where}`)
      .get(status ? { status } : {});

    return { rows, total };
  }

  countByStatus() {
    return this.db
      .prepare('SELECT status, COUNT(*) AS count FROM production_orders GROUP BY status')
      .all();
  }

  updateStatus(id, status) {
    this.statements.updateStatus.run({ id, status });
    return this.findById(id);
  }
}

module.exports = { OrderRepository };
