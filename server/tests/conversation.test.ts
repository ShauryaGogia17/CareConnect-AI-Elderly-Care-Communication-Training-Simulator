import { emptyBehaviour } from "../services/behaviour.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { createConversationRouter } from "../routes/conversation.js";
import { sessionRouter } from "../routes/sessions.js";
import type { Message } from "../services/sessions.js";
import { margaretPrompt } from "../prompts/margaret.js";

test("conversation routes preserve context and handle invalid requests", async () => {
  const calls: { history: readonly Message[]; text: string }[] = [];
  const app = express();
  app.use(express.json());
  app.use("/api/sessions", createConversationRouter(async (history, text) => {
    calls.push({ history, text });
    return { reply: `Test reply ${calls.length}`, memory: [], behaviour: emptyBehaviour() };
  }));
  app.use("/api/sessions", sessionRouter);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}/api/sessions`;
  try {
    for (const dialogue of [
      ["Good morning, Margaret. May I sit with you?", "What worries you about the shower?"],
      ["You need to shower right now.", "I'm sorry. We can wait if you prefer."],
      ["Would you prefer a wash later or some time alone?", "I understand if you would rather not."],
    ]) {
      const created = await fetch(base, { method: "POST" });
      assert.equal(created.status, 201);
      const session = await created.json() as { id: string };
      const endpoint = `${base}/${session.id}/conversation`;
      for (const text of dialogue) {
        const response = await fetch(endpoint, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        assert.equal(response.status, 201);
        const result = await response.json() as { reply: string; session: { messages: Message[] } };
        assert(result.reply);
        assert.equal(result.session.messages.at(-1)?.role, "margaret");
      }
      assert.equal(calls.at(-1)?.history.length, 2);
      assert.equal(calls.at(-1)?.history[0]?.text, dialogue[0]);
      const invalid = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: '{"text":""}',
      });
      assert.equal(invalid.status, 400);
      await fetch(`${base}/${session.id}/pause`, { method: "POST" });
      const paused = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: '{"text":"Hello"}',
      });
      assert.equal(paused.status, 409);
      await fetch(`${base}/${session.id}`, { method: "DELETE" });
    }
    assert.match(margaretPrompt, /right to refuse/);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
