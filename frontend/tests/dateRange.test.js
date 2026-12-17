import { describe, it, expect } from 'vitest';
import { buildPresets, monthGrid, shiftMonth, formatRange, orderRange } from '../src/utils/dateRange';

const now = new Date(2026, 11, 17, 9, 30);

describe('buildPresets', () => {
  it('computes ranges in local calendar days', () => {
    const by = Object.fromEntries(buildPresets(now).map((p) => [p.key, p]));
    expect(by.today).toMatchObject({ from: '2026-12-17', to: '2026-12-17' });
    expect(by.yesterday).toMatchObject({ from: '2026-12-16', to: '2026-12-16' });
    expect(by.last7).toMatchObject({ from: '2026-12-11', to: '2026-12-17' });
    expect(by.last30).toMatchObject({ from: '2026-11-18', to: '2026-12-17' });
    expect(by.thisMonth).toMatchObject({ from: '2026-12-01', to: '2026-12-31' });
    expect(by.lastMonth).toMatchObject({ from: '2026-11-01', to: '2026-11-30' });
    expect(by.next7).toMatchObject({ from: '2026-12-17', to: '2026-12-23' });
    expect(by.next30).toMatchObject({ from: '2026-12-17', to: '2027-01-15' });
  });
});

describe('monthGrid / shiftMonth / formatting', () => {
  it('lays out December 2026 (starts Tuesday) in Sunday-first weeks', () => {
    const weeks = monthGrid(2026, 11);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks[0].slice(0, 3)).toEqual([null, null, '2026-12-01']);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });

  it('rolls months across year boundaries', () => {
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
  });

  it('formats and orders ranges', () => {
    expect(formatRange('2026-12-01', '2026-12-31')).toBe('Dec 1, 2026 \u2013 Dec 31, 2026');
    expect(formatRange('2026-12-01', '2026-12-01')).toBe('Dec 1, 2026');
    expect(orderRange('2026-12-10', '2026-12-02')).toEqual({ from: '2026-12-02', to: '2026-12-10' });
  });
});
