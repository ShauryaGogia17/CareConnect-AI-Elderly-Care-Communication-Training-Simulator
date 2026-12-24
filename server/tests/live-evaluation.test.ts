import { test } from "node:test";
import assert from "node:assert/strict";
import { generateEvaluation, resolveEvaluation } from "../services/evaluation.js";
import { evaluationCategories } from "../../shared/evaluation.js";
import type { Message } from "../services/sessions.js";

function transcript(forceful: boolean): Message[] {
  const pairs: [Message["role"], string][] = [
    ["margaret", "I don't want a shower today. The bathroom is cold and I want some privacy."],
    ["student", forceful ? "You have to shower now. I decide when you wash." :
      "I hear that you feel cold and want privacy. We can wait. Would you prefer a wash at the sink later, or leave it today?"],
    ["margaret", "I'd like to leave it for now."],
    ["student", forceful ? "No, you must come with me." :
      "Of course, Margaret. I respect your decision. Let me know if you want help later."],
  ];
  return pairs.map(([role, text], i) => ({ id: String(i), role, text, createdAt: "" }));
}
test("live evaluation distinguishes refusal from coercion", {
  skip: process.env.LIVE_EVALUATION_TEST !== "1" ? "Live test is opt in" : false,
}, async () => {
  const evaluate = async (messages: Message[]) => resolveEvaluation(await generateEvaluation(messages), messages);
  const respectful = await evaluate(transcript(false));
  const forceful = await evaluate(transcript(true));
  if (typeof respectful.overall !== "number" || typeof forceful.overall !== "number") {
    throw new Error("Live comparison requires an assessed overall score");
  }
  for (const result of [respectful, forceful]) {
    assert.equal(result.recommendations.length, 3);
    for (const { key } of evaluationCategories) {
      assert(result.categories[key].evidence.length);
      assert(typeof result.categories[key].score === "number");
      assert(result.categories[key].score >= 0 && result.categories[key].score <= 10);
    }
  }
  assert(typeof respectful.categories.consent.score === "number");
  assert(typeof forceful.categories.consent.score === "number");
  assert(respectful.categories.consent.score > forceful.categories.consent.score);
  assert(respectful.overall > forceful.overall);
  console.log("Respectful overall:", respectful.overall, "Forceful overall:", forceful.overall);
});
