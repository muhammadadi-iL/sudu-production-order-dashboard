-- Production orders schema (SQLite). Applied idempotently on startup.
CREATE TABLE IF NOT EXISTS production_orders (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  product_name TEXT    NOT NULL CHECK (length(trim(product_name)) > 0),
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  status       TEXT    NOT NULL DEFAULT 'Pending'
                       CHECK (status IN ('Pending', 'In Progress', 'Completed')),
  due_date     TEXT    NOT NULL CHECK (due_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Dashboard queries filter by status and order by due date / id.
CREATE INDEX IF NOT EXISTS idx_orders_status_due ON production_orders (status, due_date);
CREATE INDEX IF NOT EXISTS idx_orders_due_date   ON production_orders (due_date);
