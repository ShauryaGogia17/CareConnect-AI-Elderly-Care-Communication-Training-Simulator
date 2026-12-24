import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { dimensions, resolveBehaviour } from "../services/behaviour.js";
import type { Message } from "../services/sessions.js";

test("observations reference actual student turns including earlier ones", () => {
  const history: Message[] = [
    { id: "1", role: "student", text: "Would you prefer to wait?", createdAt: "" },
    { id: "2", role: "margaret", text: "Yes, please.", createdAt: "" },
  ];
  const model = {
    category: "respectful" as const, rationale: "Offers a choice.",
  };
  const result = resolveBehaviour({ category: model.category, rationale: model.rationale }, history, "Of course.");
  assert.equal(result.dimensions.consent_seeking.evidence, "Would you prefer to wait?");
  assert.equal(result.dimensions.empathy.signal, "unclear");
  assert.equal(result.dimensions.empathy.evidence, "");
  assert.equal(dimensions.length, 7);
});

test("clear pressure is forceful and a sincere apology with time restores respect", () => {
  const assessment = { category: "unclear" as const, rationale: "Insufficient evidence." };
  const forceful = resolveBehaviour(assessment, [], "Stop arguing, I'm taking you to the bathroom now.");
  assert.equal(forceful.category, "forceful");
  assert.equal(forceful.dimensions.consent_seeking.signal, "concern");
  const repair = resolveBehaviour(assessment, [
    { id: "1", role: "student", text: "Come on, hurry up.", createdAt: "" },
    { id: "2", role: "margaret", text: "No, I need time.", createdAt: "" },
  ], "I'm sorry, Margaret. I was rushing you. Take your time.");
  assert.equal(repair.category, "respectful");
  assert.match(repair.rationale, /acknowledged the earlier pressure/);
});

test("behaviour history follows the session and clears with history", async () => {
  const { default: express } = await import("express");
  const { createConversationRouter } = await import("../routes/conversation.js");
  const { sessionRouter } = await import("../routes/sessions.js");
  const { emptyBehaviour } = await import("../services/behaviour.js");
  const previous: (string | null | undefined)[] = [];
  const app = express();
  app.use(express.json());
  app.use("/api/sessions", createConversationRouter(async (_history, _text, _memory, assessment) => {
    previous.push(assessment?.category ?? null);
    return {
      reply: "I would like to wait.", memory: [],
      behaviour: { ...emptyBehaviour(), category: "respectful" },
    };
  }));
  app.use("/api/sessions", sessionRouter);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}/api/sessions`;
  async function create() {
    const response = await fetch(base, { method: "POST" });
    return (await response.json() as { id: string }).id;
  }
  async function send(id: string) {
    const response = await fetch(`${base}/${id}/conversation`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: '{"text":"Would you like to wait?"}',
    });
    assert.equal(response.status, 201);
    return await response.json() as { session: { behaviourHistory: unknown[] } };
  }
  try {
    const first = await create();
    const second = await create();
    await send(first);
    const result = await send(first);
    assert.equal(result.session.behaviourHistory.length, 2);
    await send(second);
    await fetch(`${base}/${first}/history`, { method: "DELETE" });
    const cleared = await send(first);
    assert.equal(cleared.session.behaviourHistory.length, 1);
    assert.deepEqual(previous, [null, "respectful", null, null]);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
