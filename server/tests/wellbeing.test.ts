import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { createConversationRouter } from "../routes/conversation.js";
import { sessionRouter } from "../routes/sessions.js";
import { emptyBehaviour } from "../services/behaviour.js";
import { explicitDistress } from "../services/wellbeing.js";

test("explicit distress is distinguished from frustration and ordinary dialogue", () => {
  assert(explicitDistress("I'm having a panic attack."));
  assert(explicitDistress("I can't continue this simulation."));
  assert(explicitDistress("I can't do this. I'm really overwhelmed and I feel like crying."));
  assert(explicitDistress("I feel overwhelmed and need a break."));
  assert(!explicitDistress("I'm frustrated that this is taking so long."));
  assert(!explicitDistress("Oh Margaret, you're keeping me on my toes today!"));
  assert(!explicitDistress("It's okay to feel upset. I'm here, there's no rush."));
  assert(!explicitDistress("Would you prefer to wait, Margaret?"));
  assert(!explicitDistress("If I say I'm having a panic attack, what happens?"));
});

test("escalation stops role-play until the session ends", async () => {
  let calls = 0;
  const app = express();
  app.use(express.json());
  app.use("/api/sessions", createConversationRouter(async (_history, text) => {
    calls++;
    return {
      safety: text.includes("overwhelmed") ? "pause" : "continue",
      reply: "I would like to wait.", memory: [], behaviour: emptyBehaviour(),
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
  async function send(id: string, text: string) {
    const response = await fetch(`${base}/${id}/conversation`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }),
    });
    return { status: response.status, data: await response.json() as {
      reply?: string; escalation?: { message: string }; session: { status: string; messages: unknown[] };
    } };
  }
  try {
    const id = await create();
    const ordinary = await send(id, "How are you feeling about the shower?");
    assert(ordinary.data.reply);
    const frustrated = await send(id, "I'm frustrated. Let's try again.");
    assert(frustrated.data.reply);
    assert.equal(frustrated.data.session.status, "active");
    const distressed = await send(id, "I'm having a panic attack.");
    assert.equal(distressed.data.session.status, "escalated");
    assert.match(distressed.data.escalation?.message ?? "", /trainer or supervisor/);
    assert.equal(distressed.data.reply, undefined);
    assert.equal(calls, 2);
    assert.equal((await send(id, "Let's continue.")).status, 409);
    const resume = await fetch(`${base}/${id}/resume`, { method: "POST" });
    assert.equal(resume.status, 409);
    const end = await fetch(`${base}/${id}/end`, { method: "POST" });
    assert.equal((await end.json() as { status: string }).status, "ended");
    const next = await create();
    const contextual = await send(next, "I feel overwhelmed and need a break.");
    assert.equal(contextual.data.session.status, "escalated");
    assert.equal(contextual.data.reply, undefined);
    assert.equal(contextual.data.session.messages.length, 0);
    const restarted = await create();
    assert((await send(restarted, "Good morning, Margaret.")).data.reply);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
