const pad = (n) => String(n).padStart(2, '0');

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
export const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/** Local calendar date -> YYYY-MM-DD (never UTC, so it matches what the user sees). */
export const toIso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function fromIso(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);

/** Presets mirror the daterangepicker "ranges" map, plus forward-looking ones that suit due dates. */
export function buildPresets(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const range = (key, label, from, to) => ({ key, label, from: toIso(from), to: toIso(to) });
  return [
    range('today', 'Today', today, today),
    range('yesterday', 'Yesterday', addDays(today, -1), addDays(today, -1)),
    range('last7', 'Last 7 Days', addDays(today, -6), today),
    range('last30', 'Last 30 Days', addDays(today, -29), today),
    range('thisMonth', 'This Month', new Date(today.getFullYear(), today.getMonth(), 1), new Date(today.getFullYear(), today.getMonth() + 1, 0)),
    range('lastMonth', 'Last Month', new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 0)),
    range('next7', 'Next 7 Days', today, addDays(today, 6)),
    range('next30', 'Next 30 Days', today, addDays(today, 29)),
  ];
}

/** Quick picks for choosing one due date. */
export function buildSinglePresets(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = (key, label, offset) => {
    const iso = toIso(addDays(today, offset));
    return { key, label, from: iso, to: iso };
  };
  return [
    day('today', 'Today', 0),
    day('tomorrow', 'Tomorrow', 1),
    day('in3', 'In 3 days', 3),
    day('in7', 'In 1 week', 7),
    day('in14', 'In 2 weeks', 14),
    day('in30', 'In 30 days', 30),
  ];
}

/** Weeks (Sunday first) for a month; cells outside the month are null. */
export function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: first.getDay() }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(toIso(new Date(year, month, day)));
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

export function shiftMonth({ year, month }, delta) {
  const date = new Date(year, month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

const fmt = (iso) =>
  fromIso(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export function formatRange(from, to) {
  if (!from) return '';
  if (!to || to === from) return fmt(from);
  return `${fmt(from)} \u2013 ${fmt(to)}`;
}

/** Normalises two ISO dates so that `from <= to` (ISO strings sort lexicographically). */
export function orderRange(a, b) {
  return a <= b ? { from: a, to: b } : { from: b, to: a };
}
