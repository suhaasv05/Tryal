import { jStat } from 'jstat';
import type {
  CheckIn,
  Experiment,
  ExperimentTemplate,
  Result,
  StudySession,
} from '@/types/models';

export interface StatsEngine {
  calculate(
    experiment: Experiment,
    template: ExperimentTemplate,
    checkIns: CheckIn[],
    studySessions: StudySession[],
  ): Result;
}

function mean(values: number[]) {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function sampleVariance(values: number[], average: number) {
  return (
    values.reduce((total, value) => total + (value - average) ** 2, 0) /
    (values.length - 1)
  );
}

function numericOutcome(
  checkIn: CheckIn | undefined,
  studySession: StudySession | undefined,
  primaryOutcome: string,
) {
  const value =
    primaryOutcome === 'sleepMinutes'
      ? checkIn?.sleepMinutes
      : primaryOutcome === 'focus'
        ? studySession?.focus ?? checkIn?.ratings[primaryOutcome]
        : checkIn?.ratings[primaryOutcome];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function resultWithLabel(
  experimentId: string,
  groups: { on: number[]; off: number[] },
  followed: number,
  assignedOn: number,
  minUnits: number,
  minEffect: number,
): Result {
  const meanOn = groups.on.length ? mean(groups.on) : 0;
  const meanOff = groups.off.length ? mean(groups.off) : 0;
  const effect = meanOn - meanOff;
  const base: Result = {
    experimentId,
    effect,
    ciLow: effect,
    ciHigh: effect,
    probMeaningful: 0,
    label: 'inconclusive',
    nOn: groups.on.length,
    nOff: groups.off.length,
    meanOn,
    meanOff,
    followed,
    assignedOn,
  };

  if (
    groups.on.length < 2 ||
    groups.off.length < 2 ||
    groups.on.length + groups.off.length < minUnits
  ) {
    return base;
  }

  const varianceOn = sampleVariance(groups.on, meanOn);
  const varianceOff = sampleVariance(groups.off, meanOff);
  const vOn = varianceOn / groups.on.length;
  const vOff = varianceOff / groups.off.length;
  const standardError = Math.sqrt(vOn + vOff);
  const degreesOfFreedom =
    (vOn + vOff) ** 2 /
    (vOn ** 2 / (groups.on.length - 1) +
      vOff ** 2 / (groups.off.length - 1));

  if (
    !Number.isFinite(standardError) ||
    standardError <= 0 ||
    !Number.isFinite(degreesOfFreedom) ||
    degreesOfFreedom <= 0
  ) {
    return base;
  }

  const margin = jStat.studentt.inv(0.95, degreesOfFreedom) * standardError;
  const probMeaningful =
    1 -
    jStat.studentt.cdf(
      (minEffect - effect) / standardError,
      degreesOfFreedom,
    );
  const ciLow = effect - margin;
  const ciHigh = effect + margin;
  if (
    !Number.isFinite(margin) ||
    !Number.isFinite(probMeaningful) ||
    !Number.isFinite(ciLow) ||
    !Number.isFinite(ciHigh)
  ) {
    return base;
  }

  return {
    ...base,
    ciLow,
    ciHigh,
    probMeaningful: Math.max(0, Math.min(1, probMeaningful)),
    label:
      groups.on.length + groups.off.length < minUnits
        ? 'inconclusive'
        : probMeaningful >= 0.9
          ? 'strong'
          : probMeaningful >= 0.7
            ? 'some'
            : ciHigh < minEffect
              ? 'no_effect'
              : 'inconclusive',
  };
}

export class WelchStatsEngine implements StatsEngine {
  calculate(
    experiment: Experiment,
    template: ExperimentTemplate,
    checkIns: CheckIn[],
    studySessions: StudySession[],
  ): Result {
    const checkInByIndex = new Map(
      checkIns
        .filter((checkIn) => checkIn.experimentId === experiment.id)
        .map((checkIn) => [checkIn.assignmentIndex, checkIn]),
    );
    const sessionByIndex = new Map(
      studySessions
        .filter((session) => session.experimentId === experiment.id)
        .map((session) => [session.assignmentIndex, session]),
    );
    const groups = { on: [] as number[], off: [] as number[] };
    let followed = 0;
    let assignedOn = 0;

    for (const assignment of experiment.assignments) {
      if (assignment.excluded || assignment.condition === 'washout') {
        continue;
      }

      const checkIn = checkInByIndex.get(assignment.index);
      if (assignment.condition === 'on') {
        assignedOn += 1;
        const studySession = sessionByIndex.get(assignment.index);
        const followedAssignment =
          template.primaryOutcome === 'focus' && studySession?.location
            ? studySession.location === 'library'
            : checkIn?.compliance === 'yes';
        if (followedAssignment) {
          followed += 1;
        }
      }

      const value = numericOutcome(
        checkIn,
        sessionByIndex.get(assignment.index),
        template.primaryOutcome,
      );
      if (value !== undefined) {
        groups[assignment.condition].push(value);
      }
    }

    return resultWithLabel(
      experiment.id,
      groups,
      followed,
      assignedOn,
      template.minUnits,
      template.minEffect,
    );
  }
}

export const statsEngine: StatsEngine = new WelchStatsEngine();
