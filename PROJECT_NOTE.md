# CareConnect AI
## Internship project note

### Overview
CareConnect AI is a communication practice simulator for elderly-care students. Students speak or type to Margaret Wilson, a fictional 82-year-old resident with mild memory loss who is reluctant to shower. The aim is to practise listening, consent, dignity and respect for refusal.

### Design and technology
The existing React and TypeScript interface uses Tailwind CSS and Radix UI. An Express backend manages sessions and calls Groq using the default openai/gpt-oss-120b model. Structured responses contain Margaret's dialogue, memory and behaviour observations. Browser speech recognition converts speech to editable text. Browser speech synthesis reads replies aloud and supports mute and replay.

### Memory, behaviour and wellbeing
Each session has its own transcript and a compact list of remembered details. The model receives recent dialogue and memory. Behaviour recognition considers context and labels the latest approach respectful, empathetic, forceful or unclear. When a student expresses credible distress, the simulation pauses and recommends speaking with a trainer or supervisor. Escalated sessions do not receive a score. The mechanism does not contact a trainer automatically.

### Evaluation
After a normal end, the model assesses seven communication categories using the transcript. The server resolves evidence to actual student turns and calculates the overall score from the category scores. The dashboard offers suggestions, strengths, three recommendations and a downloadable report.

### Illustrative cost
Groq lists GPT OSS 120B at $0.33 per million input tokens and $0.71 per million output tokens. Assume ten turns averaging 2,400 input and 700 output tokens each, plus one evaluation of 4,500 input and 1,200 output tokens. That totals 28,500 input and 8,200 output tokens. At those rates, the estimate is $0.015227, or about 1.5 US cents per session. These are assumed token counts, including any billed reasoning tokens in output, not measured usage. Cached discounts, retries, hosting and browser speech costs are excluded. Actual costs vary.

### Limitations and future work
Sessions are held in memory and browser speech support varies. AI judgments and distress detection can be wrong. Trainer messaging is simulated. Future work could include durable session storage, educator review of scores, broader scenario coverage and measured token usage.

Source for pricing: https://console.groq.com/docs/model/openai/gpt-oss-120b
