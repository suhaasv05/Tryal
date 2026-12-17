import type {
  AppState,
  Assignment,
  CheckIn,
  Experiment,
  ExperimentTemplate,
  StudySession,
} from '@/types/models';

const templates: ExperimentTemplate[] = [
  {
    id: 'caffeine-cutoff',
    title: '2pm caffeine cutoff',
    goal: 'sleep',
    unit: 'day',
    question: 'Does stopping caffeine after 2pm improve your sleep?',
    description: 'Move your last caffeine earlier and see how your sleep changes.',
    steps: [
      'Follow the assigned cutoff or usual routine for the day.',
      'Check in each evening about the condition and your sleep.',
      'Compare sleep on cutoff days with normal days.',
    ],
    onLabel: 'Cutoff day',
    offLabel: 'Normal day',
    onText: 'No caffeine after 2pm',
    offText: 'Have caffeine as usual',
    complianceQuestion: 'Did you stop caffeine by 2pm today?',
    outcomes: [
      { key: 'rested', label: 'How rested did you feel this morning?', kind: 'rating', lowLabel: 'Exhausted', highLabel: 'Fully rested' },
      { key: 'energy', label: 'How was your afternoon energy?', kind: 'rating', lowLabel: 'Drained', highLabel: 'Energized' },
    ],
    primaryOutcome: 'sleepMinutes',
    minEffect: 10,
    minUnits: 14,
    maxUnits: 28,
    blockSize: 4,
    washout: 0,
    lengthLabel: '2–4 weeks',
    dailyEffort: '~20 sec',
    measures: 'Sleep, restfulness',
    watch: 'helps',
  },
  {
    id: 'phone-out',
    title: 'Phone out of bedroom',
    goal: 'sleep',
    unit: 'night',
    question: 'Does keeping your phone out of the bedroom improve your sleep?',
    description: 'Charge your phone outside the bedroom on assigned nights.',
    steps: [
      'On phone-out nights, leave your phone outside the bedroom.',
      'On normal nights, use your phone as usual.',
      'Rate your morning energy and compare sleep duration.',
    ],
    onLabel: 'Phone-out night',
    offLabel: 'Normal night',
    onText: 'Charge your phone outside the bedroom',
    offText: 'Use your phone as usual',
    complianceQuestion: 'Did you keep your phone out of the bedroom?',
    outcomes: [
      { key: 'energy', label: 'How was your morning energy?', kind: 'rating', lowLabel: 'Drained', highLabel: 'Energized' },
    ],
    primaryOutcome: 'sleepMinutes',
    minEffect: 10,
    minUnits: 14,
    maxUnits: 28,
    blockSize: 4,
    washout: 0,
    lengthLabel: '2–4 weeks',
    dailyEffort: '~20 sec',
    measures: 'Sleep, morning energy',
    watch: 'helps',
  },
  {
    id: 'morning-walk',
    title: 'Morning walk',
    goal: 'energy',
    unit: 'day',
    question: 'Does a short morning walk improve your afternoon energy?',
    description: 'Take a 15-minute walk before noon on assigned days.',
    steps: [
      'Take a 15-minute walk before noon on walk days.',
      'Keep your usual routine on normal days.',
      'Rate afternoon energy and compare the two conditions.',
    ],
    onLabel: 'Walk day',
    offLabel: 'Normal day',
    onText: 'Walk outside for 15+ minutes before noon',
    offText: 'Keep your usual morning routine',
    complianceQuestion: 'Did you take a 15-minute morning walk?',
    outcomes: [
      { key: 'energy', label: 'How was your afternoon energy?', kind: 'rating', lowLabel: 'Drained', highLabel: 'Energized' },
    ],
    primaryOutcome: 'energy',
    minEffect: 0.3,
    minUnits: 14,
    maxUnits: 21,
    blockSize: 4,
    washout: 0,
    lengthLabel: '2–3 weeks',
    dailyEffort: '~20 sec',
    measures: 'Energy, focus',
    watch: 'optional',
  },
  {
    id: 'library-dorm',
    title: 'Library vs. dorm',
    goal: 'focus',
    unit: 'session',
    question: 'Do you focus better studying in the library or your dorm?',
    description: 'Study in the assigned place and rate your focus after each session.',
    steps: [
      'Check the assigned place before each study session.',
      'Start the session timer and study as you normally would.',
      'Rate focus when you finish.',
    ],
    onLabel: 'Library session',
    offLabel: 'Dorm session',
    onText: 'Study in the library',
    offText: 'Study in your dorm',
    complianceQuestion: 'Did you study in the assigned place?',
    outcomes: [
      { key: 'focus', label: 'How focused were you?', kind: 'rating', lowLabel: 'Distracted', highLabel: 'Locked in' },
    ],
    primaryOutcome: 'focus',
    minEffect: 0.5,
    minUnits: 10,
    maxUnits: 16,
    blockSize: 2,
    washout: 0,
    lengthLabel: '10–16 sessions',
    dailyEffort: 'At session end',
    measures: 'Focus, session length',
    watch: 'optional',
  },
  {
    id: 'bedtime-window',
    title: 'Fixed bedtime window',
    goal: 'energy',
    unit: 'week',
    question: 'Does going to bed at the same time improve your next-day energy?',
    description: 'Keep bedtime within a 30-minute window on assigned weeks.',
    steps: [
      'Choose a realistic bedtime window before starting.',
      'Keep bedtime within 30 minutes on assigned weeks.',
      'Rate your energy each day and compare the weeks.',
    ],
    onLabel: 'Fixed-bedtime week',
    offLabel: 'Usual bedtime week',
    onText: 'Go to bed within your chosen 30-minute window',
    offText: 'Keep your usual bedtime routine',
    complianceQuestion: 'Did you stay within your bedtime window?',
    outcomes: [
      { key: 'energy', label: 'How was your next-day energy?', kind: 'rating', lowLabel: 'Drained', highLabel: 'Energized' },
    ],
    primaryOutcome: 'energy',
    minEffect: 0.3,
    minUnits: 4,
    maxUnits: 6,
    blockSize: 2,
    washout: 0,
    lengthLabel: '4–6 weeks',
    dailyEffort: '~20 sec',
    measures: 'Energy, sleep',
    watch: 'optional',
  },
];

const activePlan = [
  'on', 'off', 'off', 'on', 'off', 'on', 'on',
  'off', 'on', 'off', 'on', 'off', 'off', 'on',
] as const;

function localDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function offsetDate(date: Date, offset: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + offset);
  return localDate(next);
}

function makeAssignments(
  conditions: readonly ('on' | 'off')[],
  startDate: string,
): Assignment[] {
  const start = new Date(`${startDate}T12:00:00`);
  return conditions.map((condition, index) => ({
    index,
    date: offsetDate(start, index),
    condition,
    excluded: false,
  }));
}

function makeCheckIn(
  experimentId: string,
  assignment: Assignment,
  rating: number,
  sleepMinutes?: number,
  compliance: CheckIn['compliance'] = 'yes',
): CheckIn {
  return {
    experimentId,
    assignmentIndex: assignment.index,
    date: assignment.date,
    compliance,
    ratings: { rested: rating, energy: rating },
    ...(sleepMinutes === undefined
      ? {}
      : { sleepMinutes, sleepSource: 'watch' as const }),
  };
}

export function createSeedState(now = new Date()): AppState {
  const today = localDate(now);
  const activeStart = offsetDate(now, -5);
  const activeAssignments = makeAssignments(activePlan, activeStart);
  const activeExperiment: Experiment = {
    id: 'experiment-caffeine-active',
    templateId: 'caffeine-cutoff',
    status: 'active',
    startDate: activeStart,
    seed: 104729,
    assignments: activeAssignments,
  };

  const phoneStart = offsetDate(now, -35);
  const phoneConditions = [
    'on', 'on', 'off', 'off', 'on', 'on', 'off', 'off',
    'on', 'on', 'off', 'off', 'on', 'on', 'off', 'off',
    'on', 'off',
  ] as const;
  const phoneAssignments = makeAssignments(phoneConditions, phoneStart);
  const phoneOn = [410, 428, 436, 441, 446, 452, 455, 461, 467];
  const phoneOff = [392, 405, 414, 420, 428, 431, 437, 442, 465];
  let onIndex = 0;
  let offIndex = 0;
  const phoneCheckIns = phoneAssignments.map((assignment) => {
    const isOn = assignment.condition === 'on';
    const sleep = isOn ? phoneOn[onIndex++] : phoneOff[offIndex++];
    return {
      ...makeCheckIn(
        'experiment-phone-out-finished',
        assignment,
        3,
        sleep,
        isOn && assignment.index === 16 ? 'no' : 'yes',
      ),
      ratings: { energy: 3 },
    };
  });

  const walkStart = offsetDate(now, -63);
  const walkConditions = [
    'on', 'on', 'off', 'off', 'on', 'on', 'off', 'off', 'on', 'on', 'off',
    'off', 'on', 'on', 'off', 'off', 'on', 'on', 'off', 'off', 'on',
  ] as const;
  const walkAssignments = makeAssignments(walkConditions, walkStart);
  const walkOn = [4, 4, 3, 4, 4, 4, 3, 4, 4, 4, 4];
  const walkOff = [3, 3, 4, 3, 3, 3, 4, 3, 3, 3];
  onIndex = 0;
  offIndex = 0;
  const walkCheckIns = walkAssignments.map((assignment) => {
    const value =
      assignment.condition === 'on'
        ? walkOn[onIndex++]
        : walkOff[offIndex++];
    return {
      ...makeCheckIn(
        'experiment-morning-walk-finished',
        assignment,
        value,
      ),
      ratings: { energy: value },
    };
  });

  const studyStart = offsetDate(now, -91);
  const studyConditions = ['on', 'off', 'off', 'on', 'on', 'off'] as const;
  const studyAssignments = makeAssignments(studyConditions, studyStart);
  const studyFocus = [4, 3, 4, 3, 4, 3];
  const studySessions: StudySession[] = studyAssignments.map(
    (assignment, index) => ({
      experimentId: 'experiment-library-finished',
      assignmentIndex: assignment.index,
      startedAt: `${assignment.date}T17:00:00.000Z`,
      endedAt: `${assignment.date}T18:00:00.000Z`,
      pausedMs: 0,
      pauses: 0,
      focus: studyFocus[index],
      location: assignment.condition === 'on' ? 'library' : 'dorm',
    }),
  );

  const experiments: Experiment[] = [
    activeExperiment,
    {
      id: 'experiment-phone-out-finished',
      templateId: 'phone-out',
      status: 'finished',
      startDate: phoneStart,
      seed: 224737,
      assignments: phoneAssignments,
    },
    {
      id: 'experiment-morning-walk-finished',
      templateId: 'morning-walk',
      status: 'finished',
      startDate: walkStart,
      seed: 324528,
      assignments: walkAssignments,
    },
    {
      id: 'experiment-library-finished',
      templateId: 'library-dorm',
      status: 'finished',
      startDate: studyStart,
      seed: 499796,
      assignments: studyAssignments,
    },
    {
      id: 'experiment-bedtime-queued',
      templateId: 'bedtime-window',
      status: 'queued',
      startDate: today,
      seed: 678679,
      assignments: [],
    },
  ];

  const activeCheckIns = activeAssignments
    .slice(0, 5)
    .map((assignment, index) =>
      makeCheckIn(
        activeExperiment.id,
        assignment,
        index % 2 === 0 ? 4 : 3,
        [448, 412, 420, 455, 432][index],
      ),
    );

  return {
    templates,
    experiments,
    checkIns: [...activeCheckIns, ...phoneCheckIns, ...walkCheckIns],
    studySessions,
    results: [],
    decisions: {},
  };
}

export { localDate, offsetDate };
