# copilot.md: project memory for the coding agent

This file is your working memory for this project. Read it in full at the start of every session, before you touch any code. Update it at the end of every change, following the Self-improvement loop below.

## 1. What we are building

A demo of a self-experimentation app for college students. A student picks a habit experiment (for example, a 2pm caffeine cutoff). The app randomly assigns "on" and "off" days, collects a 20-second daily check-in, and shows whether the habit made a difference and how confident the result is.

This is a **demo**. It runs fully on the device with mock data. There are no real accounts, no backend, no wearable connection and no paid APIs.

## 2. Read order for every session

1. `copilot.md` (this file), especially **Current status** and **Learnings**.
2. `agent_info/DEMO_SPEC.pdf`: the full build spec (screens, data, design tokens, tasks).
3. `design/*.png` (optional): screen mockups that show the intended look: colors, fonts, spacing, layout and tone. They are a **guide, not a requirement**. You don't need them to build the app, and you don't need to match them pixel for pixel. The design tokens in the spec are the source of truth. If the images are missing, build from the tokens and screen descriptions alone.

If this file and the spec disagree, the spec wins unless a Learning here explains why it was changed. Note any disagreement under **Open questions for the human**.

## 3. Commands

Fill these in during Task 1 and keep them correct.

| Purpose | Command |
| --- | --- |
| Install | `npm install` |
| Run the app | `npx expo start` |
| Type check | `npx tsc --noEmit` |
| Tests | `npm test` |
| Lint | `npm run lint` |

## 4. Project map

Keep this current when you add or move folders.

```
src/app/             Expo Router screens (one file per route, including result details/Ask)
src/theme/           tokens.ts (colors, type, spacing, radii) and fonts
src/components/      shared UI (Card, Button, ScaleRating, Badge, TabBar, ResetDemoControl, ...)
src/data/            mock JSON seed files
src/services/        interfaces + mock implementations
  store.ts           DataStore (AsyncStorage-backed)
  health.ts          HealthProvider -> MockHealthProvider
  ai.ts              Explainer -> MockExplainer (optional real LLM later)
  results.ts         Calculates display-ready results through StatsEngine
  stats.ts           StatsEngine (real math, tested)
  scheduler.ts       Scheduler (seeded block randomization, tested)
src/types/           shared domain types and narrow external declarations
src/__tests__/       unit tests
design/              optional screen PNGs: visual guide only (read-only)
docs/                DEMO_SPEC.pdf (read-only)
```

## 5. Hard rules

You may not change this section. If you think a rule is wrong, write a proposal under **Proposed rule changes** and keep following the rule until the human approves it.

1. **Demo scope only.** Build only what the spec lists. No login, onboarding, settings, notifications server or analytics.
2. **Expo Go compatible.** No custom native modules and no `expo prebuild`. If a library needs a development build, don't use it.
3. **Mock every external service** behind an interface in `src/services/`. Screens never import mock data directly; they call a service.
4. **Design tokens only.** No hard-coded colors, font sizes or radii in screens or components. Import from `src/theme/tokens.ts`.
5. **Numbers come from the stats engine.** The AI explainer only rewords results it is given. It never computes an effect, a confidence label or a probability.
6. **One task at a time**, in the order in the spec. Finish its acceptance criteria before starting the next.
7. **Tests guard the math.** `stats.ts` and `scheduler.ts` must have passing tests before any screen uses them.
8. **Never commit secrets.** Keys go in `.env`, which is in `.gitignore`.
9. **Don't silently skip.** If something in the spec can't be done, stop, explain why under **Open questions**, and do the rest.

## 6. Conventions

- TypeScript `strict: true`. No `any` unless commented with the reason.
- Functional components and hooks. One screen per file in `app/`.
- Text styles come from the type scale in tokens (`display`, `title`, `body`, `label`, `mono`).
- Every touch target is at least 44 x 44 pt. Icon-only buttons get an `accessibilityLabel`.
- File names: components `PascalCase.tsx`, services and utils `camelCase.ts`.
- Small commits: one feature or fix per commit, with a message saying what and why.

## 7. Current status

Update this after every change. Mark each task `[x]` only when all its acceptance criteria pass.

- [x] Task 1: Project setup, fonts, tokens, tab navigation
- [x] Task 2: Shared components
- [x] Task 3: Mock data and services
- [x] Task 4: Scheduler + StatsEngine with tests
- [x] Task 5: Today screen
- [x] Task 6: Evening check-in
- [x] Task 7: Experiments list + Experiment details
- [x] Task 8: Study session + End of session
- [x] Task 9: Results list + Result details
- [x] Task 10: Ask about a result
- [ ] Task 11: Demo polish and reset

**Last change:** [2026-12-15] Added swipe navigation between tabs, baseline-relative percentage displays for rating outcomes, and root safe-area insets; all 38 tests, typecheck, lint, and production web export pass.
**Next step:** Verify the complete demo path in Expo Go on Android; that device walkthrough remains unverified here.

## 8. Self-improvement loop

After **every** change (a task, a fix, a refactor), before you report back, do these steps in order:

1. **Verify.** Run the type check and tests. Open the changed screen and check it against the spec's screen description and design tokens. If the PNGs in `design/` are there, use them as a guide to the overall look (colors, fonts, spacing). Small layout differences are fine; wrong colors, fonts or missing content are not.
2. **Update status.** Tick finished tasks in section 7, and set **Last change** and **Next step**.
3. **Record learnings.** Ask yourself:
   - What failed, surprised me, or took more than one attempt?
   - What would have saved time if I had known it at the start?
   - Did I discover a project fact (a library quirk, a command, a file location)?

   For each real answer, add **one line** to section 9 in this format:

   `- [YYYY-MM-DD] (area) What happened -> What to do next time.`

   Areas: `setup`, `ui`, `data`, `stats`, `ai`, `testing`, `tooling`, `process`.
4. **Keep it clean.**
   - If a new learning contradicts an old one, replace the old line; don't keep both.
   - If the same mistake shows up twice, promote it to a one-line rule in **Learned rules** (section 9a).
   - Keep the whole file under about 300 lines. When it grows past that, merge related learnings into one line and delete ones that are now obvious from the code.
   - Never record secrets, keys or personal data.
5. **Update the project map and commands** in sections 3 and 4 if they changed.
6. **Report back** to the human in 3 lines: what changed, what you learned (or "nothing new"), and the next step.

Don't skip step 3 because a change was small. "Nothing new" is a valid result, but you still have to check.

## 9. Learnings

Newest first.

- [2026-12-15] (ui) Rating-point effects are difficult to interpret as raw decimals -> express them relative to the off-condition average and keep the original group averages visibly marked `/ 5`.
- [2026-12-15] (ui) Screens can draw underneath phone status/navigation areas -> apply safe-area insets around the root navigator, not just individual tab content.
- [2026-12-15] (ui) Tab swipes should not trigger on diagonal scrolls or short drags -> require a horizontal gesture over a distance threshold and navigate only to an adjacent tab.
- [2026-12-15] (testing) React Native Testing Library's `fireEvent` has no `longPress` helper -> dispatch custom press events with `fireEvent(element, 'longPress')`.
- [2026-12-15] (ai) Guarded explanations must compare displayed/rounded values to their cited-number metadata -> generate both from the same formatted values, and fall back to result-only wording when validation fails.
- [2026-12-15] (stats) Focus-session adherence comes from the recorded study location, not the evening check-in compliance field -> compare the actual location with the assigned location.
- [2026-12-15] (testing) Expo web may not be running after a context handoff -> confirm the local route responds before attempting a visual walkthrough.
- [2026-12-15] (process) TypeScript does not preserve nullable state narrowing in nested handlers -> capture the narrowed session as a local constant after the guard before using it in callbacks.
- [2026-12-14] (tooling) Expo lint targets the default `app/` path while routes use `src/app/` -> run ESLint against `src/` directly.
- [2026-12-14] (tooling) The `@types/jstat` package is unavailable -> add only the narrow local declaration required by the stats engine.
- [2026-12-14] (testing) AsyncStorage's native module is unavailable under Jest -> mock it through a shared setup file, even when tests inject in-memory storage.
- [2026-12-14] (testing) Jest globals are not included by the Expo TypeScript config -> import test APIs from `@jest/globals`.
- [2026-12-15] (testing) React Native Testing Library v14 render and cleanup are asynchronous -> await both to prevent overlapping act calls.
- [2026-12-15] (ui) Expo web SSR can cross a local-date boundary and race storage hydration -> supply the date with a server snapshot and mount routes only after DataStore hydration.
- [2026-12-14] (stats) Include every measured assigned non-excluded unit regardless of compliance; track followed assignments separately for adherence.
- [2026-12-14] (setup) The Expo tabs template starts with a two-tab example -> configure the requested three-tab route set explicitly.

### 9a. Learned rules

Rules promoted from repeated learnings. Follow them like the conventions in section 6.

- (none yet)

## 10. Decision log

Choices that the spec left open. Format: `- [date] Decision -> reason.`

- (none yet)

## 11. Proposed rule changes

Proposals to change section 5. The human approves or rejects them.

- (none yet)

## 12. Open questions for the human

- The end-to-end Expo Go walkthrough on an Android device remains unverified in this environment.
