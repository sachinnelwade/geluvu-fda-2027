# Geluvu app

One-page animated design prototype built with React + Motion + Vite + TypeScript and the modular Firebase web SDK.
Existing visual concepts are preserved in `design-proposals/`.

## Development

Use Node 24 (`nvm use` from the repository root, if nvm is installed).

```sh
cd app
npm ci
npm run dev
```

`npm run build` checks TypeScript and creates `dist/`. `npm run preview` serves that build locally.

## Firebase

`src/lib/firebase.ts` initializes the supplied Firebase web app for `airbnbtest-fd0d3`.
Initialization does not verify backend permissions or enable Authentication, Firestore,
Storage, or Hosting. Those services will be configured when their features are added.
No deployment has been performed, and no existing Firebase Hosting site is changed.

Use `nelwadesachin4@gmail.com` for Firebase administration of this project:

```sh
firebase projects:list --account nelwadesachin4@gmail.com
```

This account has verified access to `airbnbtest-fd0d3`. Pass `--account nelwadesachin4@gmail.com`
on project administration commands. Do not change the machine-wide default account.

## Question bank

The starting data lives in `../data/analysis`. Before practice mode is implemented:

1. Verify OCR against the original PDF.
2. Split each question into its stem and options.
3. Add verified answer keys and correct topic tags.
4. Implement exam marking and the fifth “not attempted” choice.

## One-page design review

The current page explores a dark, woven target illustration and a focused recall area.
The subject scores are a proposed 190/200 target allocation, not measured performance.
Each subject has one illustrative question with confidence selection and explanatory
feedback. A 25-minute timer supports start, pause, resume, and reset. Quiet mode hides
the dashboard to leave the question in view. All practice state resets on refresh;
this prototype does not write records to Firebase.

Validated in the browser at 390px and 1440px widths, including subject switching,
answer feedback, confidence gating, session timer controls, and quiet mode.

## React and motion

`App.tsx` composes the subject selector, animated target field, recall room, and timer.
`components/LivingField.tsx` draws a continuously deforming canvas with travelling
light, pointer parallax, and click ripples. Subject changes interpolate the field
colour and shape. `RecallRoom.tsx` owns answer and confidence state, while
`FocusTimer.tsx` calculates remaining time from a deadline rather than counting
interval ticks. Motion handles entry, exit, selection, and feedback transitions.

The header pauses ambient motion. System reduced-motion preferences disable
continuous movement and parallax. The canvas skips drawing while offscreen or
while the document is hidden, and React effects clean up observers and timers.

## Kannada learning experience

The hero button opens `components/StudyJourney.tsx`, a contained four-stage sequence
based on `notes/kannada-01-varnamale.md` and its 49-letter classification:

1. Notice the three families: 13 vowels, 2 yogavaha, 34 consonants.
2. Reconstruct their counts with accessible family and number buttons.
3. Answer a recall question and explicitly record confidence on a 0–100 dial.
4. Apply the distinction to a new question, then review actual session evidence.

Incorrect reconstructions must be corrected before advancing. Recall feedback
explains the selected distractor and flags confident errors. Completion returns
the two-question result to the dashboard and settles ambient motion; the 190/200
target remains separate from these results. Lesson attempts reset on exit, and
all evidence resets on refresh. Nothing is saved to Firebase.

Browser QA covered a swapped-count correction, both recall outcomes, confidence
gating, completion totals, return-to-field evidence, exit cancellation, and phone
layout without horizontal overflow.

## Loading content

The Kannada journey fetches its lesson and questions from
`/content/lessons/kannada/varnamale.json`. The daily brief panel fetches the newest
entry in `/content/current-affairs/index.json`, then only that dated pack.
`/content/catalog.json` indexes subjects, topics, raw input counts, lesson paths,
and future approved question bundles. See `../data/content/README.md` for the
cloud agent and publication policy. No API key is available to the React app.
