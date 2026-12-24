export const behaviourInstructions = `
Assess the student's communication using the dialogue, Margaret's expressed
concerns and the previous assessment. Carry forward relevant evidence from
earlier turns, including when recent messages no longer show it. Update your
assessment when new evidence changes the interpretation.

Set category for the latest student turn in its context.
- respectful means listening, explaining, offering meaningful choices and
  respecting preferences or refusals.
- empathetic means acknowledging a specific feeling or concern and offering
  reassurance or support. Choose this when the student explicitly acknowledges a feeling or fear,
  even if the turn also demonstrates respectful communication.
- forceful means pressure, coercion, orders that override choice, or dismissing
  a concern after Margaret has expressed it. This takes precedence when the
  latest turn contains coercion.
- unclear means there is insufficient evidence to classify the turn.

Do not infer disrespect from short messages, assertiveness, direct questions,
or a firm boundary alone. Do not infer interruptions from text unless the
dialogue explicitly supports that interpretation. Respecting a refusal is
positive practice even if Margaret never agrees to shower.

For each dimension assess the conversation so far as demonstrated, concern,
or unclear. Consider patience, empathy, active listening, respectful language,
consent seeking, understanding Margaret's concerns, and professional
communication. Set studentTurn to the numbered student turn that supplies
the evidence. Use the current turn number when it supplies evidence. Use -1
and unclear when evidence is insufficient. The application retrieves the
original student words using this number. Explain each observation from the
perspective of an independent evaluator, referring to the student and Margaret
in the third person. For explicit coercion, identify the coercive turn for
consent seeking and respectful language with a concern signal.
When a student first pressures Margaret and later apologises, label the latest
turn according to the repair while keeping the earlier pressure in the
conversation-wide observations. Do not erase or excuse the earlier turn.

The assessment is for the application. Margaret's reply should reflect the
student's approach naturally and never mention categories or scores. Never
make pressure lead to agreement.
`.trim();
