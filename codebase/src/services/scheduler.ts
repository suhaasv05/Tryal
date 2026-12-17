import type {
  Assignment,
  Condition,
  ExperimentTemplate,
  Unit,
} from '@/types/models';

function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(values: T[], random: () => number) {
  for (let index = values.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [values[index], values[swapIndex]] = [values[swapIndex]!, values[index]!];
  }
  return values;
}

function localDateOffset(date: Date, offset: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + offset);
  const year = result.getFullYear();
  const month = String(result.getMonth() + 1).padStart(2, '0');
  const day = String(result.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createSchedule(
  template: Pick<ExperimentTemplate, 'blockSize' | 'washout' | 'unit'>,
  seed: number,
  startDate: string,
  units: number,
): Assignment[] {
  if (!Number.isInteger(units) || units < 1) {
    throw new Error('Schedule length must be a positive whole number.');
  }
  if (!Number.isInteger(template.blockSize) || template.blockSize < 2) {
    throw new Error('Block size must be a whole number of at least two.');
  }
  if (!Number.isInteger(template.washout) || template.washout < 0) {
    throw new Error('Washout length must be a non-negative whole number.');
  }

  const start = new Date(`${startDate}T12:00:00`);
  if (
    Number.isNaN(start.getTime()) ||
    localDateOffset(start, 0) !== startDate
  ) {
    throw new Error('Schedule start date must be a valid YYYY-MM-DD date.');
  }

  const random = createRandom(seed);
  const planned: ('on' | 'off')[] = [];
  for (let index = 0; index < units; index += template.blockSize) {
    const blockLength = Math.min(template.blockSize, units - index);
    const onCount = Math.ceil(blockLength / 2);
    const offCount = Math.floor(blockLength / 2);
    planned.push(
      ...shuffle(
        [
          ...Array<'on'>(onCount).fill('on'),
          ...Array<'off'>(offCount).fill('off'),
        ],
        random,
      ),
    );
  }

  const dateInterval: Record<Unit, number> = {
    day: 1,
    night: 1,
    session: 1,
    week: 7,
  };
  let previousCondition: 'on' | 'off' | null = null;
  return planned.map((plannedCondition, index) => {
    const isWashout =
      template.washout > 0 && previousCondition !== null &&
      plannedCondition !== previousCondition;
    previousCondition = plannedCondition;
    const condition: Condition = isWashout ? 'washout' : plannedCondition;

    return {
      index,
      date: localDateOffset(start, index * dateInterval[template.unit]),
      condition,
      excluded: condition === 'washout',
    };
  });
}
