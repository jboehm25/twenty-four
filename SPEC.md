# Twenty-Four: Life in the UK test practice

Two people, two iPhones, one month, one attempt. Needed for about 90 days.

## Facts the app is built on (checked on GOV.UK, 12 Dec 2026)

- 24 questions, 45 minutes, 75% to pass, which is 18 correct.
- £50 a go, booked at least 3 days ahead, with the same original ID used to book.
- Only the official handbook, *Life in the United Kingdom: A Guide for New Residents*, is tested.
- The live questions are not published. TSO sells official practice questions, which it says are not the live ones.

## Decisions

| Decision | Choice | Reason |
|---|---|---|
| Form | Static web app added to the Home Screen | No App Store, developer account or Xcode |
| Offline | Service worker caches every file at first open | Works on the Tube |
| Storage | `localStorage` on each phone | No server, login or shared personal data |
| Code | Plain HTML, CSS and JS modules, no dependencies, no build step | Least to go wrong |
| Source | Only the official guide: *Life in the United Kingdom: A Guide for New Residents*, 3rd edition, 25th impression 2022, © Crown copyright 2013 | It is the only thing the test covers |
| Wording | Original. The guide's text is not copied into this repository | The site is public; the guide may be reproduced free of charge only for private study or within organisations |
| Personal data | No names in the code or on the site | The hosted page is public |

## Requirements

**R1 Question bank**
- R1.1 At least 300 questions, covering all five chapters.
- R1.2 Four forms, as in the real test: one answer from four, two answers from four, true/false, and which of two statements is correct.
- R1.3 Every question has an explanation giving background, not just a repeat of the answer.
- R1.5 Every fact in a question, right answer, explanation, card, poster or story comes from the guide. Each question records the page it was checked against. Wrong options may use outside names, because they are never taught as true.
- R1.4 No duplicates. The guide names Queen Elizabeth II as monarch, so content says "the monarch". Where another figure may have changed, the question says it is the guide's figure.

**R2 Mock test**
- R2.1 24 different questions, 45 minutes, pass at 18.
- R2.2 Mix by chapter: 1, 1, 9, 7, 6. The Home Office publishes no weighting; this is an estimate from handbook length.
- R2.3 No feedback until the end, then a review of every mistake.
- R2.4 A two-answer question scores only if both are right.
- R2.5 The clock uses real time, and an interrupted test resumes.
- R2.6 A test left to run out with under half answered is not recorded. Unanswered questions never count as missed.

**R3 Memory schedule**
- R3.1 A right answer moves an item up a box (reviewed after 1, 4, 9, then 16 days). A wrong one sends it back to the start.
- R3.2 In a month-long plan no day asks for more than 80 questions, even after missed days. New material always fits; reviews fill the rest, least-known first.
- R3.3 New material is spread so all of it has been seen 5 days before the test.

**R4 Two ways to learn** (chosen at first open, changeable, all content open to both)
- R4.1 *Pictures and repetition*: colour-coded flashcards, drawn emblems and boards, short drills. Explanations are folded away.
- R4.2 *Stories and context*: short chapters on causes and consequences, each followed by its own questions. Explanations are always open.

**R5 Today screen**: days left, what to do today, and an honest readiness verdict.
- R5.1 Ready: the last three mocks are all 21 or more and at least 80% of questions have been seen.
- R5.2 Nearly: the last three mocks are all 18 or more.

**R6 iPhone**: installs with its own icon, full screen, respects the notch, 44pt touch targets, works in airplane mode.

## Out of scope

Accounts, syncing between phones, notifications, analytics.
