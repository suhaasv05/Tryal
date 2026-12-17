import { describe, expect, it } from '@jest/globals';
import { createSchedule } from '@/services/scheduler';
import type { ExperimentTemplate } from '@/types/models';

const template = (
  overrides: Partial<ExperimentTemplate> = {},
): Pick<ExperimentTemplate, 'blockSize' | 'washout' | 'unit'> => ({
  blockSize: 4,
  washout: 0,
  unit: 'day',
  ...overrides,
});

describe('createSchedule', () => {
  it('creates a deterministic plan of the requested length balanced per block', () => {
    const first = createSchedule(template(), 42, '2026-12-14', 14);
    const repeated = createSchedule(template(), 42, '2026-12-14', 14);

    expect(first).toEqual(repeated);
    expect(first).toHaveLength(14);
    for (let index = 0; index < 12; index += 4) {
      expect(first.slice(index, index + 4).filter((item) => item.condition === 'on')).toHaveLength(2);
      expect(first.slice(index, index + 4).filter((item) => item.condition === 'off')).toHaveLength(2);
    }
    expect(first.slice(12).filter((item) => item.condition === 'on')).toHaveLength(1);
    expect(first.slice(12).filter((item) => item.condition === 'off')).toHaveLength(1);
  });

  it('marks the first assignment after a condition switch as washout', () => {
    const assignments = createSchedule(
      template({ blockSize: 2, washout: 1 }),
      1,
      '2026-12-14',
      4,
    );

    expect(assignments).toHaveLength(4);
    expect(assignments[1]).toMatchObject({
      condition: 'washout',
      excluded: true,
    });
    expect(assignments.map((item) => item.date)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
    ]);
  });

  it('spaces weekly assignments seven days apart', () => {
    const assignments = createSchedule(
      template({ unit: 'week', blockSize: 2 }),
      42,
      '2026-12-14',
      2,
    );

    expect(assignments[1]?.date).toBe('2026-12-21');
  });

  it('rejects invalid lengths and dates', () => {
    expect(() => createSchedule(template(), 1, '2026-12-14', 0)).toThrow(
      'positive whole number',
    );
    expect(() => createSchedule(template(), 1, '2026-02-30', 4)).toThrow(
      'valid YYYY-MM-DD',
    );
  });
});
