import { statsEngine } from '@/services/stats';
import type { AppState, Experiment, ExperimentTemplate, Result } from '@/types/models';

export type CalculatedResult = {
  experiment: Experiment;
  template: ExperimentTemplate;
  result: Result;
};

export function calculateExperimentResult(
  state: AppState,
  experimentId: string,
): CalculatedResult | null {
  const experiment = state.experiments.find(
    (item) => item.id === experimentId,
  );
  if (!experiment) {
    return null;
  }
  const template = state.templates.find(
    (item) => item.id === experiment.templateId,
  );
  if (!template) {
    return null;
  }
  return {
    experiment,
    template,
    result: statsEngine.calculate(
      experiment,
      template,
      state.checkIns,
      state.studySessions,
    ),
  };
}
