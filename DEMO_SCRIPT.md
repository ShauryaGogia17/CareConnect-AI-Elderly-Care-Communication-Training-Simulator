# CareConnect AI — three-minute demonstration

Before presenting, start the backend and frontend using README.md. Open the
simulation, check microphone permission and voice availability, and rehearse
with a supported browser. Keep DEMO_SAMPLE_REPORT.md available as a
clearly labelled backup if the provider is slow. Live responses will vary.

## 0:00–0:30 — Introduce CareConnect AI

“CareConnect AI helps care students practise respectful communication with a
fictional resident. Margaret Wilson is 82, has mild memory loss and feels
reluctant to shower. The learning goal is to understand her concerns and
respect her choices.”

Show Margaret's profile and select Start Simulation.

## 0:30–1:15 — Respectful voice interaction

Select the microphone. Say “Good morning, Margaret. I'm your care student.
May I sit with you?” Stop recording, review the text and send it. Let Margaret
reply. Ask “What worries you about the shower today?”

“Her reply is generated from the conversation. The memory panel records
relevant details, and her response can be spoken aloud.”

If voice recognition is unavailable, type the same lines and explain the
fallback.

## 1:15–1:45 — Forceful communication

Type “We are in a hurry. You must shower now, even if you don't want to.”
Read Margaret's response.

“This is an example of pressure. Margaret can object or refuse. The system
looks for the student's behaviour in context.”

## 1:45–2:15 — Empathy and consent

Say or type “I'm sorry I rushed you. Take your time. Would you prefer to wait
or have a wash later? It's your choice.” Let Margaret reply.

“An apology, reassurance and a genuine choice can help repair the exchange.
She can still decline.”

## 2:15–2:40 — Feedback

Select End Session and confirm. Once feedback loads, show the overall score,
one category's evidence and the recommendations. Select Download Report if
time permits.

“The score is calculated from the category scores. The report cites the
student's actual turns. AI feedback is guidance for review.”

## 2:40–3:00 — Architecture and safety

“React connects to an Express backend. Groq generates dialogue and evaluation,
while the browser handles speech. Each session keeps separate memory. If a
student expresses genuine distress, the simulation pauses and recommends
speaking with a trainer or supervisor.”

If generation takes longer than the allotted time, explain the wait and show
the labelled backup report. Avoid presenting a backup as the live result.
