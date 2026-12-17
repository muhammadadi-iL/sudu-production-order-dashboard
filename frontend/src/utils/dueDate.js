const MS_PER_DAY = 86_400_000;

const toLocalMidnight = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
};

/** Human hint for a due date relative to today (local calendar days). Completed orders get none. */
export function dueHint(dueDate, status, now = new Date()) {
  if (status === 'Completed') return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const days = Math.round((toLocalMidnight(dueDate) - today) / MS_PER_DAY);

  if (days < 0) return { text: `Overdue ${-days}d`, tone: 'late' };
  if (days === 0) return { text: 'Due today', tone: 'soon' };
  if (days === 1) return { text: 'Due tomorrow', tone: 'soon' };
  if (days <= 3) return { text: `In ${days} days`, tone: 'soon' };
  return { text: `In ${days} days`, tone: 'ok' };
}
