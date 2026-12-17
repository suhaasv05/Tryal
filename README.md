# Tryal: Self-experimentation app for college students

> Stop guessing which habits work for you. Test them.

## The idea

Students hear the same advice constantly: sleep more, cut caffeine, study in the library. But advice that works on average might not work for *you*.

Most habit apps try to answer this by finding correlations in your data, like "you sleep better on days you work out." Correlations are easy to misread, though. Maybe workout days are also low-stress days, or maybe you only work out when you already feel good.

This app runs **small randomized experiments on yourself** instead. The app decides which days you follow a habit and which days you don't, so other factors balance out. If your results differ, the habit is the likely cause.

## How it works

1. **Pick an experiment**, such as a 2pm caffeine cutoff.
2. **Follow the daily assignment.** Some days are cutoff days, others are normal days, chosen at random.
3. **Check in each evening** in about 20 seconds. Sleep data can come from your watch.
4. **Get an honest result:** how much the habit helped, and how sure the app is. It labels each result as Strong evidence, Some evidence, Inconclusive or Likely no effect.

The statistics are calculated by tested code. AI only explains the results in plain language and never makes up the numbers.

## Example experiments

| Experiment | Question |
| --- | --- |
| 2pm caffeine cutoff | Does stopping caffeine early help me sleep longer? |
| Phone out of bedroom | Do I sleep better when my phone charges elsewhere? |
| Morning walk | Does a 15-minute walk give me more afternoon energy? |
| Library vs. dorm | Where do I actually focus better? |

## Status

Early development. The first goal is a demo for Android, built with Expo and React Native, that runs on mock data. The technical spec is in [`docs/DEMO_SPEC.pdf`](agent_info/Technical Document.pdf).

```bash
npm install
npx expo start   # open in Expo Go on Android
```

*Not medical advice. Results are personal observations from your own data.*
