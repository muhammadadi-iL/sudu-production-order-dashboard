const { computePriorityScore, priorityLabel } = require('../src/services/priorityScore');
const { canTransition } = require('../src/services/orderStatus');
const { FIXED_NOW } = require('./helpers');

describe('computePriorityScore', () => {
  const score = (quantity, dueDate, status = 'Pending') =>
    computePriorityScore({ quantity, dueDate, status }, FIXED_NOW);

  it('scores closer due dates higher for the same quantity', () => {
    expect(score(100, '2026-12-19')).toBeGreaterThan(score(100, '2027-01-10'));
  });

  it('scores larger quantities higher for the same due date', () => {
    expect(score(5000, '2026-12-25')).toBeGreaterThan(score(10, '2026-12-25'));
  });

  it('caps overdue orders and stays within 0-100', () => {
    const overdue = score(1_000_000, '2020-01-01');
    expect(overdue).toBeLessThanOrEqual(100);
    expect(overdue).toBe(score(1_000_000, '2026-12-17'));
  });

  it('gives completed orders a zero score', () => {
    expect(score(5000, '2026-12-18', 'Completed')).toBe(0);
  });

  it('maps scores to labels', () => {
    expect([priorityLabel(80), priorityLabel(50), priorityLabel(10)]).toEqual(['High', 'Medium', 'Low']);
  });
});

describe('status workflow', () => {
  it('allows Pending <-> In Progress and In Progress -> Completed only', () => {
    expect(canTransition('Pending', 'In Progress')).toBe(true);
    expect(canTransition('In Progress', 'Pending')).toBe(true);
    expect(canTransition('In Progress', 'Completed')).toBe(true);
    expect(canTransition('Pending', 'Completed')).toBe(false);
    expect(canTransition('Completed', 'Pending')).toBe(false);
  });
});
