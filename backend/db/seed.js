/* Seeds demo data (idempotent: only when the table is empty, or with --force). */
const config = require('../src/config');
const { openDatabase } = require('../src/db/connection');
const { todayIso } = require('../src/utils/dates');

const addDays = (n) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return todayIso(d);
};

const SEED = [
  ['Hydraulic Pump Assembly HP-200', 120, 'In Progress', 3],
  ['Stainless Steel Valve SV-12', 2500, 'Pending', 5],
  ['Control Panel CP-X1', 40, 'Pending', 21],
  ['Aluminium Housing AH-77', 8000, 'In Progress', 2],
  ['Servo Motor SM-450', 300, 'Completed', -4],
  ['PCB Controller Board PCB-9', 5000, 'Pending', 10],
  ['Conveyor Belt Module CB-3', 15, 'Pending', 45],
  ['Pneumatic Cylinder PC-60', 900, 'In Progress', 7],
  ['Gearbox GB-18:1', 220, 'Pending', 14],
  ['Sensor Kit SK-Opti', 12000, 'Pending', 1],
  ['Cable Harness CH-440', 1800, 'Completed', -10],
  ['Bearing Set BS-6204', 600, 'Pending', 30],
];

const db = openDatabase(config.dbPath);
const { total } = db.prepare('SELECT COUNT(*) AS total FROM production_orders').get();

if (total > 0 && !process.argv.includes('--force')) {
  console.log(`Database already contains ${total} orders; skipping seed (use --force to reseed).`);
} else {
  const insert = db.prepare(
    'INSERT INTO production_orders (product_name, quantity, status, due_date) VALUES (?, ?, ?, ?)',
  );
  db.transaction(() => {
    if (process.argv.includes('--force')) db.exec('DELETE FROM production_orders');
    for (const [name, qty, status, offset] of SEED) insert.run(name, qty, status, addDays(offset));
  })();
  console.log(`Seeded ${SEED.length} production orders into ${config.dbPath}`);
}
db.close();
