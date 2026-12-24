# CareConnect AI
## Internship project note

### Overview and design choices
CareConnect AI is a communication-practice simulator for elderly-care students. Students speak or type with Margaret Wilson, a fictional 82-year-old resident who has mild memory loss and is reluctant to shower. The existing React and TypeScript interface remains in place; Tailwind CSS and Radix UI provide its styling and controls. An Express API manages isolated in-memory sessions. Margaret's short replies use Groq's Qwen 3.8 27B in instruction mode; GPT-OSS 120B is the default model for end-of-session evaluation. Browser speech recognition and speech synthesis provide voice input and output without a separate speech service in the app.

### Memory, behaviour and wellbeing
The server keeps each session's transcript and compact memory. It records a student's name and selected concerns and preferences from dialogue, then supplies that context to Margaret. Behaviour indicators use the student's actual wording and conversation context; clear pressure is treated as forceful, while a later apology and change of approach remains visible. Clear first-person distress phrases pause role-play and display a supportive recommendation to contact a trainer. The prototype does not contact a trainer automatically.

### Feedback and evaluation
After a normal session, feedback covers seven categories and includes evidence from student turns, explanations and suggestions. Communication, consent and dignity summaries appear first. Categories without evidence are marked “Not assessed” and omitted from the overall score; pressure lowers consent and dignity scores, and later repair is recorded alongside it.

### Illustrative AI cost per session
Assume ten dialogue turns with 2,400 input and 100 output tokens each, plus one evaluation with 4,500 input and 1,200 output tokens. At the listed rates, dialogue costs about $0.0232 (Qwen: $0.80/M input and $4.00/M output) and evaluation about $0.00234 (GPT-OSS 120B: $0.33/M input and $0.71/M output). Estimated total: **$0.02554, approximately 2.6 US cents per session**. This is a token-count estimate, not measured billing; actual context and output vary. It excludes hosting, retries and any browser-provided speech service charges. [Qwen pricing](https://console.groq.com/docs/model/qwen/qwen3.8-27b) · [GPT-OSS 120B pricing](https://console.groq.com/docs/model/openai/gpt-oss-120b).

### Limitations and next steps
Sessions are held in server memory and are lost after a server restart. Browser voice support varies. Keyword-based memory and behaviour indicators can miss indirect meaning; AI dialogue and feedback can also be inconsistent, so scores need educator review. Next steps: pilot the five practice scenarios with a trainer, measure actual token use and response latency, broaden and review behaviour and wellbeing examples, and add persistent storage if the prototype is adopted for ongoing use. Qwen 3.8 27B is listed as a preview model, so confirm its availability before a longer-term deployment.
