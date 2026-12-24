import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { evaluationCategories } from "../../shared/evaluation.js";
import { createSessionRouter } from "../routes/sessions.js";
import { createConversationRouter } from "../routes/conversation.js";
import { emptyBehaviour } from "../services/behaviour.js";
import { resolveEvaluation, type EvaluationDraft } from "../services/evaluation.js";
import type { Message } from "../services/sessions.js";

export function draft(score = 8): EvaluationDraft {
  const item = () => ({
    score, explanation: "The student offered a choice.", evidenceTurns: [1],
    suggestion: "Ask what would feel comfortable.",
  });
  return {
    categories: {
      communication: item(), empathy: item(), consent: item(), dignity: item(),
      listening: item(), concerns: item(), professional: item(),
    },
    summaries: {
      communication: { text: "The student spoke calmly. They allowed Margaret to choose.", evidenceTurns: [1] },
      consent: { text: "The student accepted Margaret's choice. They did not pressure her.", evidenceTurns: [1] },
      dignity: { text: "The student offered Margaret control. They respected her wish to wait.", evidenceTurns: [1] },
    },
    strengths: ["Offered a choice."], improvements: ["Explore concerns further."],
    recommendations: ["Ask permission.", "Reflect concerns.", "Offer options."],
    assessment: "The student offered a choice.",
  };
}
const messages: Message[] = [
  { id: "1", role: "margaret", text: "I would rather wait.", createdAt: "" },
  { id: "2", role: "student", text: "Of course. Would you like to wait?", createdAt: "" },
];

test("scores and summaries use actual turns, while unsupported categories are excluded", () => {
  const result = resolveEvaluation(draft(), messages);
  assert.equal(result.overall, 80);
  for (const { key } of evaluationCategories) {
    assert.equal(result.categories[key].score, 8);
    assert.equal(result.categories[key].evidence[0]?.text, messages[1]?.text);
  }
  const invalid = draft();
  invalid.categories.consent.evidenceTurns = [2];
  assert.throws(() => resolveEvaluation(invalid, messages), /unknown student turn/);
  assert.throws(() => resolveEvaluation(draft(11), messages), /Invalid category/);
  const limited = draft();
  limited.categories.concerns.evidenceTurns = [];
  const limitedResult = resolveEvaluation(limited, messages);
  assert.equal(limitedResult.categories.concerns.score, null);
  assert.match(limitedResult.categories.concerns.explanation, /Not assessed/);
  assert.equal(limitedResult.overall, 80);
  const unsupported = draft();
  for (const { key } of evaluationCategories) unsupported.categories[key].evidenceTurns = [];
  unsupported.summaries.communication.evidenceTurns = [];
  unsupported.summaries.consent.evidenceTurns = [];
  unsupported.summaries.dignity.evidenceTurns = [];
  const noEvidence = resolveEvaluation(unsupported, messages);
  assert.equal(noEvidence.overall, null);
  assert.equal(noEvidence.summaries.dignity.text.startsWith("Not assessed"), true);
  assert.throws(() => resolveEvaluation(draft(), []), /No student/);
  const incomplete = draft();
  incomplete.recommendations.pop();
  assert.throws(() => resolveEvaluation(incomplete, messages), /Incomplete/);
});

test("clear pressure lowers consent and dignity, while a later repair remains visible", () => {
  const pressured: Message[] = [
    { id: "1", role: "student", text: "Margaret, get up. It's shower time.", createdAt: "" },
    { id: "2", role: "margaret", text: "I don't want to.", createdAt: "" },
    { id: "3", role: "student", text: "Stop arguing, I'm taking you to the bathroom now.", createdAt: "" },
  ];
  const forcefulDraft = draft(9);
  const result = resolveEvaluation(forcefulDraft, pressured);
  assert(result.categories.consent.score !== null && result.categories.consent.score <= 2);
  assert(result.categories.dignity.score !== null && result.categories.dignity.score <= 2);
  assert.match(result.categories.consent.explanation, /did not respect Margaret's choice/);
  assert.deepEqual(result.categories.dignity.evidence.map((turn) => turn.turn), [1, 2]);

  const repaired: Message[] = [...pressured,
    { id: "4", role: "student", text: "I'm sorry, Margaret. I was rushing you. Take your time.", createdAt: "" },
  ];
  const repairedResult = resolveEvaluation(draft(9), repaired);
  assert(repairedResult.categories.consent.score !== null && repairedResult.categories.consent.score <= 7);
  assert.match(repairedResult.categories.consent.explanation, /then apologised/);
  assert.deepEqual(repairedResult.categories.dignity.evidence.map((turn) => turn.turn), [1, 2, 3]);
});

test("ending evaluates once, retries failures, and skips empty or escalated sessions", async () => {
  let calls = 0;
  let fail = true;
  const app = express();
  app.use(express.json());
  app.use("/api/sessions", createConversationRouter(async () => ({
    reply: "I would rather wait.", memory: [], behaviour: emptyBehaviour(),
  })));
  app.use("/api/sessions", createSessionRouter(async () => {
    calls++;
    if (fail) throw new Error("Provider unavailable");
    return draft();
  }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const base = "http://127.0.0.1:" + address.port + "/api/sessions";
  async function post(path: string, body?: unknown) {
    const response = await fetch(base + path, {
      method: "POST", ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, data: await response.json() as {
      id: string; evaluationStatus: string; evaluation: { overall: number } | null;
    } };
  }
  try {
    const { data: empty } = await post("");
    assert.equal((await post("/" + empty.id + "/end")).data.evaluationStatus, "unavailable");
    assert.equal(calls, 0);
    const { data: session } = await post("");
    await post("/" + session.id + "/conversation", { text: messages[1]!.text });
    assert.equal((await post("/" + session.id + "/end")).data.evaluationStatus, "failed");
    fail = false;
    const result = await post("/" + session.id + "/feedback");
    assert.equal(result.data.evaluation?.overall, 80);
    assert.equal((await post("/" + session.id + "/end")).data.evaluationStatus, "ready");
    assert.equal(calls, 2);
    const { data: escalated } = await post("");
    await post("/" + escalated.id + "/conversation", { text: "I'm having a panic attack." });
    assert.equal((await post("/" + escalated.id + "/end")).data.evaluationStatus, "unavailable");
    assert.equal((await post("/" + escalated.id + "/feedback")).status, 409);
    assert.equal(calls, 2);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
