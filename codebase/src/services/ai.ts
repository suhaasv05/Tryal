import type { ExperimentTemplate, Label, Result } from '@/types/models';

export interface Explanation {
  text: string;
  numbersCited: number[];
  labelCited: Label;
}

export interface Explainer {
  summarize(
    result: Result,
    template: ExperimentTemplate,
  ): Promise<Explanation>;
  answer(
    question: string,
    result: Result,
    template: ExperimentTemplate,
  ): Promise<string>;
}

const labelText: Record<Label, string> = {
  strong: 'Strong evidence',
  some: 'Some evidence',
  inconclusive: 'Inconclusive',
  no_effect: 'Likely no effect',
};

export class MockExplainer implements Explainer {
  async summarize(
    result: Result,
    template: ExperimentTemplate,
  ): Promise<Explanation> {
    const usesSleepMinutes = template.primaryOutcome === 'sleepMinutes';
    const effect = formatEffect(result.effect, template.primaryOutcome);
    const low = formatEffect(result.ciLow, template.primaryOutcome);
    const high = formatEffect(result.ciHigh, template.primaryOutcome);
    const ratingComparison = describeRatingComparison(result, template);
    const wording: Record<Label, string> = {
      strong: usesSleepMinutes
        ? `Your ${template.title.toLowerCase()} experiment found a clear improvement of about ${effect}.`
        : `${ratingComparison} This looks like a clear pattern.`,
      some: usesSleepMinutes
        ? `You saw about ${effect} on ${template.onLabel.toLowerCase()}s. It is a promising pattern, but not certain yet.`
        : `${ratingComparison} It is a promising pattern, but not certain yet.`,
      inconclusive:
        'There is not enough evidence yet to tell whether this habit helped.',
      no_effect:
        'The result suggests this habit probably did not make a meaningful difference for you.',
    };
    const interval =
      usesSleepMinutes &&
      (result.label === 'strong' || result.label === 'some')
        ? ` The likely range is ${low} to ${high}.`
        : '';
    return {
      text: `${wording[result.label]}${interval}`,
      numbersCited: usesSleepMinutes &&
        (result.label === 'strong' || result.label === 'some')
          ? [
              displayedValue(result.effect),
              displayedValue(result.ciLow),
              displayedValue(result.ciHigh),
            ]
          : [],
      labelCited: result.label,
    };
  }

  async answer(
    question: string,
    result: Result,
    template: ExperimentTemplate,
  ) {
    const lower = question.toLowerCase();
    if (lower.includes('certain') || lower.includes('sure')) {
      if (template.primaryOutcome !== 'sleepMinutes') {
        return 'There is uncertainty in how much the average rating may change. The difference could vary across future sessions.';
      }
      return `The likely range is ${formatEffect(result.ciLow, template.primaryOutcome)} to ${formatEffect(result.ciHigh, template.primaryOutcome)}. A wide range means there is still uncertainty.`;
    }
    if (lower.includes('more') || lower.includes('nights') || lower.includes('data')) {
      return 'More observations can narrow the range. If the experiment is still active, keep following the assigned schedule.';
    }
    if (lower.includes('next') || lower.includes('try')) {
      return 'Choose another experiment from the curated library that matches a goal you want to explore.';
    }
    if (lower.includes('unit') || lower.includes('counted')) {
      return `This experiment compares assigned ${template.unit === 'session' ? 'study sessions' : template.unit === 'night' ? 'nights' : 'days'} with an outcome recorded.`;
    }
    return "I can answer questions about this experiment's numbers. Try one of the suggestions.";
  }
}

function formatEffect(value: number, outcome: string) {
  const digits = displayDigits(value);
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  const amount = `${sign}${Math.abs(value).toFixed(digits)}`;
  return outcome === 'sleepMinutes' ? `${amount} minutes` : amount;
}

function displayDigits(value: number) {
  return Math.abs(value) < 1 ? 2 : 1;
}

function pluralCondition(label: string) {
  return `${label.toLowerCase()}s`;
}

function describeRatingComparison(
  result: Result,
  template: ExperimentTemplate,
) {
  const direction = result.effect < 0 ? 'lower' : 'higher';
  return `Your average ${template.primaryOutcome} score was ${direction} on ${pluralCondition(template.onLabel)} than on ${pluralCondition(template.offLabel)}.`;
}

function displayedValue(value: number) {
  return Number(value.toFixed(displayDigits(value)));
}

function citedNumbers(text: string) {
  const matches = text.matchAll(/[+-]?\d+(?:\.\d+)?%?/g);
  const values: number[] = [];
  for (const match of matches) {
    const index = match.index ?? 0;
    const end = index + match[0].length;
    if (
      /[A-Za-z]/.test(text[index - 1] ?? '') ||
      /[A-Za-z]/.test(text[end] ?? '')
    ) {
      continue;
    }
    const value = Number.parseFloat(match[0]);
    values.push(match[0].endsWith('%') ? value / 100 : value);
  }
  return values;
}

function rounded(value: number) {
  return Number(value.toFixed(2));
}

function allowedNumbers(result: Result) {
  const allowed = new Set<number>();
  const countFields = new Set(['nOn', 'nOff', 'followed', 'assignedOn']);
  for (const [field, value] of Object.entries(result)) {
    if (typeof value !== 'number') {
      continue;
    }
    const digits = countFields.has(field)
      ? 0
      : Math.abs(value) < 1
        ? 2
        : 1;
    allowed.add(Number(value.toFixed(digits)));
  }
  return allowed;
}

function citedLabel(text: string): Label | null {
  const labels: [RegExp, Label][] = [
    [/\bstrong evidence\b/i, 'strong'],
    [/\bsome evidence\b/i, 'some'],
    [/\binconclusive\b/i, 'inconclusive'],
    [/\blikely no effect\b/i, 'no_effect'],
  ];
  return labels.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}

export function verifyExplanation(explanation: Explanation, result: Result) {
  if (
    explanation.labelCited !== result.label ||
    (citedLabel(explanation.text) !== null &&
      citedLabel(explanation.text) !== result.label)
  ) {
    return false;
  }
  const allowed = allowedNumbers(result);
  const inText = citedNumbers(explanation.text).map(rounded);
  const listed = explanation.numbersCited.map(rounded);
  return (
    inText.length === listed.length &&
    inText.every(
      (value, index) => allowed.has(value) && value === listed[index],
    ) &&
    listed.every((value) => allowed.has(value))
  );
}

export function verifyAnswer(answer: string, result: Result) {
  const answerLabel = citedLabel(answer);
  const allowed = allowedNumbers(result);
  return (
    (answerLabel === null || answerLabel === result.label) &&
    citedNumbers(answer).every((value) => allowed.has(rounded(value)))
  );
}

export function safeFallbackSummary(
  result: Result,
  template: ExperimentTemplate,
): Explanation {
  if (template.primaryOutcome !== 'sleepMinutes') {
    const text =
      result.label === 'inconclusive'
        ? 'There is not enough evidence yet to tell whether this habit helped.'
        : result.label === 'no_effect'
          ? 'The result suggests this habit probably did not make a meaningful difference for you.'
          : describeRatingComparison(result, template);
    return {
      text,
      numbersCited: [],
      labelCited: result.label,
    };
  }

  const effect = formatEffect(result.effect, template.primaryOutcome);
  const low = formatEffect(result.ciLow, template.primaryOutcome);
  const high = formatEffect(result.ciHigh, template.primaryOutcome);
  return {
    text: `${labelText[result.label]}: estimated change ${effect}. Likely range: ${low} to ${high}.`,
    numbersCited: [
      displayedValue(result.effect),
      displayedValue(result.ciLow),
      displayedValue(result.ciHigh),
    ],
    labelCited: result.label,
  };
}

export function safeFallbackAnswer(result: Result) {
  return `This result is ${labelText[result.label].toLowerCase()}. It includes ${result.nOn} on and ${result.nOff} off observations.`;
}

export function guardAnswer(answer: string, result: Result) {
  return verifyAnswer(answer, result) ? answer : safeFallbackAnswer(result);
}

export const explainer: Explainer = new MockExplainer();
