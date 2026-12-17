export type Goal = 'sleep' | 'energy' | 'focus';
export type Unit = 'day' | 'night' | 'session' | 'week';
export type Condition = 'on' | 'off' | 'washout';
export type Label = 'strong' | 'some' | 'inconclusive' | 'no_effect';
export type Compliance = 'yes' | 'partly' | 'no';
export type SleepSource = 'watch' | 'manual';
export type StudyLocation = 'library' | 'dorm' | 'other';

export interface OutcomeDef {
  key: string;
  label: string;
  kind: 'rating' | 'sleepMinutes';
  lowLabel?: string;
  highLabel?: string;
}

export interface ExperimentTemplate {
  id: string;
  title: string;
  goal: Goal;
  unit: Unit;
  question: string;
  description: string;
  steps: string[];
  onLabel: string;
  offLabel: string;
  onText: string;
  offText: string;
  complianceQuestion: string;
  outcomes: OutcomeDef[];
  primaryOutcome: string;
  minEffect: number;
  minUnits: number;
  maxUnits: number;
  blockSize: number;
  washout: number;
  lengthLabel: string;
  dailyEffort: string;
  measures: string;
  watch: 'needed' | 'helps' | 'optional';
}

export interface Assignment {
  index: number;
  date: string;
  condition: Condition;
  excluded: boolean;
}

export interface Experiment {
  id: string;
  templateId: string;
  status: 'active' | 'queued' | 'finished';
  startDate: string;
  seed: number;
  assignments: Assignment[];
}

export interface CheckIn {
  experimentId: string;
  assignmentIndex: number;
  date: string;
  compliance: Compliance;
  ratings: Record<string, number>;
  sleepMinutes?: number;
  sleepSource?: SleepSource;
  note?: string;
}

export interface StudySession {
  experimentId: string;
  assignmentIndex: number;
  startedAt: string;
  endedAt: string | null;
  pausedMs: number;
  pauses: number;
  pausedAt?: string | null;
  focus?: number;
  location?: StudyLocation;
}

export interface Result {
  experimentId: string;
  effect: number;
  ciLow: number;
  ciHigh: number;
  probMeaningful: number;
  label: Label;
  nOn: number;
  nOff: number;
  meanOn: number;
  meanOff: number;
  followed: number;
  assignedOn: number;
}

export interface AppState {
  templates: ExperimentTemplate[];
  experiments: Experiment[];
  checkIns: CheckIn[];
  studySessions: StudySession[];
  results: Result[];
  decisions: Record<string, 'run_more' | 'keep_habit'>;
}
