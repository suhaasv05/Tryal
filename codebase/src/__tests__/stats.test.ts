import { describe, expect, it } from '@jest/globals';
import { createSeedState } from '@/data/seed';
import { WelchStatsEngine } from '@/services/stats';
import type {
  Assignment,
  CheckIn,
  Experiment,
  ExperimentTemplate,
} from '@/types/models';

const engine = new WelchStatsEngine();

describe('WelchStatsEngine', () => {
  const seed = createSeedState(new Date(2026, 11, 14, 12));

  it('matches the seeded phone-out result', () => {
    const experiment = seed.experiments.find(
      (item) => item.id === 'experiment-phone-out-finished',
    )!;
    const template = seed.templates.find((item) => item.id === 'phone-out')!;
    const result = engine.calculate(
      experiment,
      template,
      seed.checkIns,
      seed.studySessions,
    );

    expect(result.effect).toBeCloseTo(18, 1);
    expect(result.ciLow).toBeCloseTo(1.8, 1);
    expect(result.ciHigh).toBeCloseTo(34.2, 1);
    expect(result.probMeaningful).toBeCloseTo(0.8, 2);
    expect(result.label).toBe('some');
    expect(result.followed).toBe(8);
    expect(result.assignedOn).toBe(9);
  });

  it('matches the seeded morning-walk result', () => {
    const experiment = seed.experiments.find(
      (item) => item.id === 'experiment-morning-walk-finished',
    )!;
    const template = seed.templates.find((item) => item.id === 'morning-walk')!;
    const result = engine.calculate(
      experiment,
      template,
      seed.checkIns,
      seed.studySessions,
    );

    expect(result.effect).toBeCloseTo(0.62, 2);
    expect(result.ciLow).toBeCloseTo(0.31, 2);
    expect(result.ciHigh).toBeCloseTo(0.93, 2);
    expect(result.probMeaningful).toBeCloseTo(0.95, 2);
    expect(result.label).toBe('strong');
  });

  it('keeps the seeded six-session study inconclusive below minUnits', () => {
    const experiment = seed.experiments.find(
      (item) => item.id === 'experiment-library-finished',
    )!;
    const template = seed.templates.find((item) => item.id === 'library-dorm')!;
    const result = engine.calculate(
      experiment,
      template,
      seed.checkIns,
      seed.studySessions,
    );

    expect(result.nOn + result.nOff).toBe(6);
    expect(result.label).toBe('inconclusive');
    expect(result.followed).toBe(3);
    expect(result.assignedOn).toBe(3);
  });

  it('returns an inconclusive finite result for missing or one-sided data', () => {
    const experiment = makeExperiment([
      assignment(0, 'on'),
      assignment(1, 'on'),
    ]);
    const result = engine.calculate(experiment, template(), [], []);

    expect(result.label).toBe('inconclusive');
    expect(Number.isFinite(result.effect)).toBe(true);
    expect(Number.isFinite(result.probMeaningful)).toBe(true);

    const oneSided = engine.calculate(
      experiment,
      template(),
      [
        checkIn(experiment.id, 0, 4),
        checkIn(experiment.id, 1, 3),
      ],
      [],
    );
    expect(oneSided.label).toBe('inconclusive');
    expect(oneSided.nOff).toBe(0);
  });

  it('treats identical outcomes as inconclusive without producing NaN', () => {
    const experiment = makeExperiment([
      assignment(0, 'on'),
      assignment(1, 'on'),
      assignment(2, 'off'),
      assignment(3, 'off'),
    ]);
    const result = engine.calculate(
      experiment,
      template(),
      [0, 1, 2, 3].map((index) => checkIn(experiment.id, index, 4)),
      [],
    );

    expect(result.label).toBe('inconclusive');
    expect(result.ciLow).toBe(0);
    expect(result.ciHigh).toBe(0);
    expect(Number.isFinite(result.probMeaningful)).toBe(true);
  });

  it('includes outcomes even when the assigned condition was not followed', () => {
    const experiment = makeExperiment([
      assignment(0, 'on'),
      assignment(1, 'on'),
      assignment(2, 'off'),
      assignment(3, 'off'),
    ]);
    const checkIns = [
      checkIn(experiment.id, 0, 4, 'no'),
      checkIn(experiment.id, 1, 4),
      checkIn(experiment.id, 2, 3),
      checkIn(experiment.id, 3, 3),
    ];
    const result = engine.calculate(experiment, template(), checkIns, []);

    expect(result.nOn).toBe(2);
    expect(result.effect).toBe(1);
    expect(result.followed).toBe(1);
  });
});

function assignment(index: number, condition: 'on' | 'off'): Assignment {
  return {
    index,
    date: `2026-01-${String(index + 1).padStart(2, '0')}`,
    condition,
    excluded: false,
  };
}

function makeExperiment(assignments: Assignment[]): Experiment {
  return {
    id: 'test-experiment',
    templateId: 'test-template',
    status: 'finished',
    startDate: '2026-01-01',
    seed: 1,
    assignments,
  };
}

function template(): ExperimentTemplate {
  return {
    id: 'test-template',
    title: 'Test',
    goal: 'energy',
    unit: 'day',
    question: '',
    description: '',
    steps: [],
    onLabel: 'On',
    offLabel: 'Off',
    onText: '',
    offText: '',
    complianceQuestion: '',
    outcomes: [],
    primaryOutcome: 'energy',
    minEffect: 0.3,
    minUnits: 2,
    maxUnits: 4,
    blockSize: 2,
    washout: 0,
    lengthLabel: '',
    dailyEffort: '',
    measures: '',
    watch: 'optional',
  };
}

function checkIn(
  experimentId: string,
  assignmentIndex: number,
  energy: number,
  compliance: CheckIn['compliance'] = 'yes',
): CheckIn {
  return {
    experimentId,
    assignmentIndex,
    date: '2026-01-01',
    compliance,
    ratings: { energy },
  };
}
