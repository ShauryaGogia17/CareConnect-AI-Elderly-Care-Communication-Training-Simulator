# CareConnect AI

CareConnect AI is an interactive elderly-care communication training simulator.
Students practise a conversation with Margaret Wilson, an 82-year-old fictional
resident who experiences mild memory loss and is reluctant to shower. Margaret
can refuse care. The simulation provides feedback on communication and consent.

## Features

- AI-generated dialogue, contextual memory and per-turn behaviour recognition
- Browser speech recognition and speech synthesis, with editable transcripts,
  mute and replay controls
- Wellbeing pause and a recommendation to contact a trainer or supervisor
- End-of-session evaluation across seven categories, evidence and suggestions,
  an overall score and a downloadable text report
- Pause, resume, restart, session history and local display-name settings

Trainer messaging is a frontend demonstration. It does not contact a trainer.
The sample history entries are illustrative. Newly completed session scores are
saved in browser storage.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, TanStack Router, Radix UI |
| Backend | Node.js, Express 5, TypeScript, Zod |
| AI | Groq Chat Completions; conversation defaults to qwen/qwen3.8-27b |
| Voice | Browser SpeechRecognition and SpeechSynthesis APIs |
| Tests | Node test runner, tsx, React Testing Library, jsdom |

## Architecture

The React simulation calls the Express API through the same origin. During
development Vite starts the backend and forwards /api requests to port 3001 by default. The backend
creates separate in-memory sessions, sends conversation context to Groq, and
stores the returned dialogue, memory and behaviour observations. It resolves
feedback evidence against the recorded student turns when a session ends.
The browser handles speech recognition and playback. Browser support and
recognition processing depend on the browser and operating system.

A category without supporting evidence is shown as “Not assessed” and excluded
from the overall score. The overall score is hidden when no category can be
assessed. The feedback starts with short, evidence-linked summaries of
communication, consent and dignity, followed by all seven detailed categories.
Older local history records without a usable score remain readable and display
“Not assessed”. The server holds session state in memory. Navigation preserves the active
simulation within the running browser app. Reloading the page or restarting the
server loses the active session. Completed score summaries are stored locally
in the browser. The report can be downloaded while the feedback is displayed.

## Installation

Prerequisites

- Node.js 22.12 or newer and npm
- A Groq API key for live AI responses and feedback
- A supported browser for voice features

From the extracted project directory

~~~bash
npm ci
cp .env.example .env
~~~

Edit .env and set GROQ_API_KEY to your Groq key. The server reads this variable.
The example file contains no key. The application can start without a key, but
live AI replies and evaluations require one.

## Run locally

From the project directory, run

~~~bash
npm run dev
~~~

This starts the frontend and local backend together. If the backend is already
running, Vite reuses it. Keep the terminal open while using the application.

Open the URL printed by Vite, usually http://localhost:5173. Select Start
Simulation, type a message or use the microphone, and select Send. End the
session to generate feedback. Allow microphone access when the browser asks.

To run the built frontend and API from one process

~~~bash
npm run build
npm run server
~~~

Open http://127.0.0.1:3001. For a Node host, configure the process to run
`npm run build` as its build command and `npm run server` as its start command.
The server reads `HOST` and `PORT` from the process environment; set `HOST` to
`0.0.0.0` on hosts that require a public interface and let the host provide its
assigned `PORT`. For local verification, run
`HOST=127.0.0.1 PORT=3001 npm run server` after building. Alternatively,
`npm run preview` starts Vite preview with the local API after a build.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| GROQ_API_KEY | Empty | Groq credential used by the backend |
| GROQ_MODEL | openai/gpt-oss-120b | Model identifier for dialogue and evaluation |
| GROQ_CONVERSATION_MODEL | qwen/qwen3.8-27b | Faster model used for Margaret's replies |
| PORT | 3001 | Express listening port |
| HOST | 127.0.0.1 | Express listening address |

The Vite development proxy points to 127.0.0.1:3001. If you change the backend
address or port, update the proxy target in vite.config.ts to match.
Conversation generation uses a 20-second provider timeout, no automatic model
retry, disabled reasoning mode and a bounded response size to keep turn latency
down. The browser request times out after 30 seconds and restores the input so
the student can try again.

## API reference

All paths below are relative to the backend origin. JSON request bodies use
Content-Type application/json.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /api/health | Returns the server status |
| POST | /api/sessions | Create a session; optional body with scenarioOpening set to true |
| GET | /api/sessions/:id | Read session state and recorded messages |
| POST | /api/sessions/:id/conversation | Send text and generate Margaret's reply or a wellbeing pause |
| POST | /api/sessions/:id/messages | Record a student message without generating a reply |
| POST | /api/sessions/:id/pause | Pause an active session |
| POST | /api/sessions/:id/resume | Resume a paused session |
| POST | /api/sessions/:id/end | End the session and generate feedback when applicable |
| POST | /api/sessions/:id/feedback | Retry evaluation for an ended, non-escalated session |
| DELETE | /api/sessions/:id/history | Clear transcript, memory and evaluation |
| DELETE | /api/sessions/:id | Remove the session |

Example API check

~~~bash
curl http://127.0.0.1:3001/api/health
curl -X POST http://127.0.0.1:3001/api/sessions \
  -H 'Content-Type: application/json' -d '{"scenarioOpening":true}'
~~~

Copy the returned id into SESSION_ID, then send a turn

~~~bash
SESSION_ID='paste-the-returned-id'
curl -X POST "http://127.0.0.1:3001/api/sessions/$SESSION_ID/conversation" \
  -H 'Content-Type: application/json' \
  -d '{"text":"Good morning Margaret. May I sit with you?"}'
curl -X POST "http://127.0.0.1:3001/api/sessions/$SESSION_ID/end"
~~~

Conversation requests accept 1 to 4000 characters. The response includes reply
and session, or escalation and session when wellbeing requires a pause.
The frontend supplies an Idempotency-Key for conversation retries. Evaluation
status and results are included in the ended session. Provider failures may
return 502 or a failed evaluation status. Unknown sessions return 404.

## Testing

Run local automated checks without calling Groq

~~~bash
npm run typecheck
npm run test:conversation
npm run test:voice
npm run test:tts
npm run test:feedback:ui
npm run test:integration
npm run build
~~~

The conversation suite includes server tests for memory, behaviour, wellbeing
and evaluation. The integration suite exercises the UI against Express with
test generators, including retries and session restart. Voice tests use simulated
browser speech engines. Test a real microphone and speakers in a supported
browser for hardware verification.

Optional live tests use the configured Groq account and consume API usage

~~~bash
npm run test:integration:live
npm run test:wellbeing:live
npm run test:feedback:live
npm run test:e2e:live
~~~

The live end-to-end test is paced and may take several minutes. Provider rate
limits can cause retries or failures. See TESTING_REPORT.md for observed results
and limitations.

## Project files

- src/components and src/pages contain the interface.
- src/hooks contains simulation state and browser speech integration.
- src/lib contains API calls and local session summaries.
- server/routes contains the HTTP endpoints.
- server/services and server/prompts contain session state, AI integration,
  evaluation and wellbeing logic.
- shared contains shared scenario and evaluation definitions.
- server/tests and tests contain automated tests.
- PROJECT_NOTE.md and output/pdf/project-note.pdf contain the project note.
- DEMO_SCRIPT.md contains the three-minute demonstration plan.
- DEMO_SAMPLE_REPORT.md is an example report.
- TESTING_REPORT.md records the available test results and known limitations.

## Known limitations

- Active sessions are in memory and do not survive a server restart. Browser
  refresh also starts a new client session.
- Browser speech support, permissions and voice quality vary. Some browsers
  use online recognition services.
- AI dialogue, memory extraction, behaviour classification and feedback can be
  mistaken. Scores are training guidance and require human review.
- Wellbeing detection can miss or misinterpret statements. It recommends
  contacting a trainer and does not automatically contact one.
- Trainer messaging is simulated. No trainer portal or shared database is
  included.
- Live provider availability, pricing and rate limits may change.
