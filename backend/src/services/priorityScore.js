const { daysBetween, todayIso } = require('../utils/dates');

const QUANTITY_WEIGHT = 0.4;
const URGENCY_WEIGHT = 0.6;
const QUANTITY_SATURATION = 10_000; // units at which the quantity component reaches 100%
const URGENCY_HORIZON_DAYS = 30; // orders due further out than this get zero urgency

/**
 * Mock "AI" priority score (0-100): larger quantity and closer (or overdue) due date => higher score.
 * Deterministic and explainable on purpose; it is the seam where an ML model could later plug in.
 * Completed orders always score 0 because there is nothing left to prioritise.
 */
function computePriorityScore({ quantity, dueDate, status }, now = new Date()) {
  if (status === 'Completed') return 0;

  const quantityFactor = Math.min(Math.log10(quantity + 1) / Math.log10(QUANTITY_SATURATION + 1), 1);
  const daysLeft = daysBetween(todayIso(now), dueDate);
  const urgencyFactor = Math.min(Math.max((URGENCY_HORIZON_DAYS - daysLeft) / URGENCY_HORIZON_DAYS, 0), 1);

  return Math.round((quantityFactor * QUANTITY_WEIGHT + urgencyFactor * URGENCY_WEIGHT) * 100);
}

function priorityLabel(score) {
  if (score >= 70) return 'High';
  if (score >= 40) return 'Medium';
  return 'Low';
}

module.exports = { computePriorityScore, priorityLabel };
