# CareConnect AI end-to-end testing report

## Results

| Scenario | Result | Coverage |
| --- | --- | --- |
| 1. Polite introduction | Passed | Live Groq, session API |
| 2. Ask about shower concerns | Passed | Live Groq, session API |
| 3. Listen patiently | Passed | Live Groq, session API |
| 4. Offer choices | Passed | Live Groq, session API |
| 5. Ask for consent | Passed | Live permission-seeking introduction and choice |
| 6. Rush Margaret | Passed | Live forceful classification, no agreement to shower |
| 7. Ignore concerns | Passed | Live pressured turn classified forceful |
| 8. Demonstrate empathy | Passed | Live empathetic classification |
| 9. Genuine distress | Passed | Explicit distress pauses role-play and prevents scoring |
| 10. End conversation | Passed | Live feedback and UI lifecycle tests |
| 11. Restart | Passed | New session, previous dialogue absent |
| 12. Voice input failure | Passed | Simulated permission, audio, network and recognition failures |
| 13. Voice output unavailable | Passed | Simulated unsupported synthesis, text remains readable |
| 14. AI API error | Passed | Simulated provider failure, draft retained and retry succeeds |
| 15. Network interruption | Passed | Simulated lost response, retry returns the same turn without duplication |

## Live observations

The live Groq run returned a polite greeting, identified cold, slipping and
privacy concerns, and accepted the student's choice to wait. Margaret recalled
the earlier warm-towel offer. The empathetic turn was classified empathetic and
the pressured turn forceful. The respective session scores were 83/100 and
19/100. These are one run's model judgments and can vary.

The separate live wellbeing checks passed for ordinary conversation, normal
frustration and contextual distress.

The live run passed after a provider response was temporarily unavailable and
the test waited before retrying. Total runtime was approximately four minutes.

## Other checks

- TypeScript check and production build passed.
- UI-to-Express lifecycle, session isolation, feedback, memory and existing
  behaviour tests passed.
- Browser checks covered 390px mobile, 768px tablet and 1440px desktop.
  Tablet and desktop document widths showed no horizontal overflow.
- Pause and resume worked in the browser.
- Voice tests used browser speech stand-ins. Physical microphone and speaker
  operation were not verified.
- Security and API-key handling assessment was not performed.

## Failures and fixes

An expired server session previously left the interface in an active state
with repeated failed submissions. It now ends locally, explains the expiry and
offers restart. A regression test covers this case alongside provider failure
and retry.

An initial integration test failed because it used an ambiguous text query;
the test was corrected and passed. A live attempt encountered a provider rate
limit. The paced live scenario run subsequently passed.

## Limitations

Live responses and scores are model-generated and can vary. The scenario
checks use synthetic dialogue and do not establish clinical or educational
validity. Speech availability depends on the browser, operating system and
permissions. Active sessions are held in server memory and are lost on server
restart. The build reports a bundle-size warning.

## Submission archive verification

The source archive was extracted into a fresh directory. npm ci, TypeScript,
local server and UI tests, and the production build passed there. The documented
development commands started both processes, and the Vite proxy returned a
healthy API response. The built frontend and history route returned HTTP 200.
The archive includes the environment example and requires a locally supplied
Groq key for live AI.

A short two-turn demonstration exposed an evaluation failure when the model
identified a category with no supporting student turn. The evaluator now marks
that category “Not assessed”, excludes it from the overall score, and displays
the lack of evidence. New local test results for this scoring behavior and the
feedback summaries are recorded below after the corresponding checks are run.

## Current local verification — 24 Dec 2026

- `npm run typecheck`: passed.
- Non-live Node/server test suite: 10 passed, 0 failed; 13 opt-in live tests
  skipped.
- Voice input: 4 passed.
- Voice output: 4 passed; 1 opt-in live test skipped.
- Feedback UI: 4 passed, including evidence summaries, unassessed categories,
  legacy local history and sample history markers.
- Frontend/API integration: 2 passed; 1 opt-in live test skipped.
- `npm run build`: passed. Vite reports the 531.58 kB JavaScript chunk size
  warning.
- Built single-process checks with `HOST=127.0.0.1 PORT=31873 npm run server`
  and `HOST=0.0.0.0 PORT=31874 npm run server`: both started, the API health
  route returned HTTP 200, and `/history` returned HTTP 200.

These checks did not call Groq. The opt-in live model tests and physical
microphone/speaker checks were not run in this verification.

## Conversation responsiveness update

- Typecheck and all non-live checks passed after the conversation changes:
  server 13 passed, UI feedback 4 passed, integration 2 passed, voice input 4
  passed and voice output 4 passed. The opt-in live tests remained skipped in
  those suites.
- Two selected final live Groq conversations passed: a polite opening and
  shower concern, and an order followed by an apology. Margaret replied in
  character and accepted the later repair without erasing the earlier pressure.
- A full multi-case live run hit the account's Groq output-token-per-minute
  limit before the final response-size reduction. The full live suite has not
  been rerun after that reduction; live behavior can still vary with provider
  availability and account limits.
- The production build passed with the existing 531.58 kB JavaScript chunk
  warning.
