import { describe, expect, it } from '@jest/globals';
import {
  explainer,
  guardAnswer,
  safeFallbackSummary,
  verifyAnswer,
  verifyExplanation,
} from '@/services/ai';
import { createSeedState } from '@/data/seed';
import { statsEngine } from '@/services/stats';

const state = createSeedState(new Date(2026, 11, 14, 12));
const experiment = state.experiments.find(
  (item) => item.id === 'experiment-phone-out-finished',
)!;
const template = state.templates.find((item) => item.id === 'phone-out')!;
const result = statsEngine.calculate(
  experiment,
  template,
  state.checkIns,
  state.studySessions,
);

describe('MockExplainer guardrail', () => {
  it('accepts a summary whose numbers and label match the computed result', async () => {
    const explanation = await explainer.summarize(result, template);
    expect(verifyExplanation(explanation, result)).toBe(true);
  });

  it('rejects unsupported numbers and labels in summaries', async () => {
    const explanation = await explainer.summarize(result, template);
    expect(
      verifyExplanation(
        {
          ...explanation,
          text: explanation.text.replace('+18.0', '+999.0'),
        },
        result,
      ),
    ).toBe(false);
    expect(
      verifyExplanation(
        { ...explanation, labelCited: 'strong' },
        result,
      ),
    ).toBe(false);
  });

  it('replaces answer text that cites a number not present in the result', () => {
    expect(verifyAnswer('The result changed by 999 minutes.', result)).toBe(
      false,
    );
    expect(verifyAnswer('The result changed by 1 minute.', result)).toBe(
      false,
    );
    expect(guardAnswer('The result changed by 999 minutes.', result)).toBe(
      `This result is some evidence. It includes ${result.nOn} on and ${result.nOff} off observations.`,
    );
    expect(
      guardAnswer('The likely range is +1.8 to +34.2 minutes.', result),
    ).toBe('The likely range is +1.8 to +34.2 minutes.');
  });

  it('builds a result-only summary fallback that passes verification', () => {
    const fallback = safeFallbackSummary(result, template);
    expect(verifyExplanation(fallback, result)).toBe(true);
  });

  it('describes rating-scale results without presenting raw point differences', async () => {
    const ratingTemplate = state.templates.find(
      (item) => item.id === 'morning-walk',
    )!;
    const ratingExperiment = state.experiments.find(
      (item) => item.id === 'experiment-morning-walk-finished',
    )!;
    const ratingResult = statsEngine.calculate(
      ratingExperiment,
      ratingTemplate,
      state.checkIns,
      state.studySessions,
    );
    const explanation = await explainer.summarize(
      ratingResult,
      ratingTemplate,
    );

    expect(explanation.text).toContain(
      'Your average energy score was higher on walk days than on normal days.',
    );
    expect(explanation.text).not.toContain('0.62');
    expect(explanation.numbersCited).toEqual([]);
    expect(verifyExplanation(explanation, ratingResult)).toBe(true);

    const answer = await explainer.answer(
      'Why isn’t this certain?',
      ratingResult,
      ratingTemplate,
    );
    expect(answer).not.toContain('0.62');
    expect(verifyAnswer(answer, ratingResult)).toBe(true);
  });
});
