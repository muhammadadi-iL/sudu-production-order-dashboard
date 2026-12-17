import { describe, it, expect } from 'vitest';
import { dueHint } from '../src/utils/dueDate';

const now = new Date(2026, 11, 17, 15, 0);

describe('dueHint', () => {
  it('flags overdue, today, tomorrow and later dates', () => {
    expect(dueHint('2026-12-14', 'Pending', now)).toEqual({ text: 'Overdue 3d', tone: 'late' });
    expect(dueHint('2026-12-17', 'Pending', now)).toEqual({ text: 'Due today', tone: 'soon' });
    expect(dueHint('2026-12-18', 'In Progress', now)).toEqual({ text: 'Due tomorrow', tone: 'soon' });
    expect(dueHint('2026-12-20', 'Pending', now)).toEqual({ text: 'In 3 days', tone: 'soon' });
    expect(dueHint('2027-01-10', 'Pending', now)).toEqual({ text: 'In 24 days', tone: 'ok' });
  });

  it('has no hint for completed orders', () => {
    expect(dueHint('2026-12-01', 'Completed', now)).toBeNull();
  });
});
