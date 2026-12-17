import type { ExperimentTemplate, Result } from '@/types/models';

export type ResultDisplayValues = {
  effect: number;
  ciLow: number;
  ciHigh: number;
  minEffect: number;
  unit: 'min' | '%' | 'points';
  digits: number;
};

export function getResultDisplayValues(
  result: Result,
  template: ExperimentTemplate,
): ResultDisplayValues {
  if (template.primaryOutcome === 'sleepMinutes') {
    return {
      effect: result.effect,
      ciLow: result.ciLow,
      ciHigh: result.ciHigh,
      minEffect: template.minEffect,
      unit: 'min',
      digits: 0,
    };
  }

  if (result.meanOff > 0 && Number.isFinite(result.meanOff)) {
    const asPercent = (value: number) => (value / result.meanOff) * 100;
    return {
      effect: asPercent(result.effect),
      ciLow: asPercent(result.ciLow),
      ciHigh: asPercent(result.ciHigh),
      minEffect: asPercent(template.minEffect),
      unit: '%',
      digits: 0,
    };
  }

  return {
    effect: result.effect,
    ciLow: result.ciLow,
    ciHigh: result.ciHigh,
    minEffect: template.minEffect,
    unit: 'points',
    digits: 2,
  };
}

export function formatSignedValue(value: number, digits: number) {
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toFixed(digits)}`;
}

export function formatResultListEffect(
  result: Result,
  template: ExperimentTemplate,
) {
  const display = getResultDisplayValues(result, template);
  const effect = formatSignedValue(display.effect, display.digits);

  if (display.unit === 'min') {
    return `${effect} min sleep`;
  }
  if (display.unit === '%') {
    return `${effect}% ${template.primaryOutcome} score vs. ${template.offLabel.toLowerCase()}s' average`;
  }
  return `${effect} ${template.primaryOutcome} points`;
}

export function formatResultDirection(
  result: Result,
  template: ExperimentTemplate,
) {
  const direction = result.effect < 0 ? 'lower' : 'higher';
  const onCondition = `${template.onLabel.toLowerCase()}s`;
  const offCondition = `${template.offLabel.toLowerCase()}s`;
  if (template.primaryOutcome === 'sleepMinutes') {
    return `${result.effect < 0 ? 'less' : 'more'} sleep on ${onCondition}`;
  }
  return `${direction} ${template.primaryOutcome} score on ${onCondition} than on ${offCondition}`;
}
