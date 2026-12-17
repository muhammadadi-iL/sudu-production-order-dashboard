/* Seeds demo data (idempotent: only when the table is empty, or with --force). */
const config = require('../src/config');
const { openDatabase } = require('../src/db/connection');
const { ensureSeed } = require('./ensureSeed');

const db = openDatabase(config.dbPath);
const force = process.argv.includes('--force');
const inserted = ensureSeed(db, { force });
if (inserted === 0) {
  const { total } = db.prepare('SELECT COUNT(*) AS total FROM production_orders').get();
  console.log(`Database already contains ${total} orders; skipping seed (use --force to reseed).`);
} else {
  console.log(`Seeded ${inserted} production orders into ${config.dbPath}`);
}
db.close();
