import { emptyBehaviour } from "../services/behaviour.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { createConversationRouter } from "../routes/conversation.js";
import { sessionRouter } from "../routes/sessions.js";
import { compactMemory, type MemoryItem, updateConversationMemory } from "../services/memory.js";

test("compact memory retains the student's name and Margaret's stated concerns", () => {
  const memory = updateConversationMemory([], "Good morning. My name is Sam.", "The bathroom is cold and I worry about slipping.");
  assert(memory.some((item) => item.kind === "student_detail" && /Sam/.test(item.detail)));
  assert(memory.some((item) => item.kind === "concern" && /cold/.test(item.detail)));
  assert(memory.some((item) => item.kind === "concern" && /slipping/.test(item.detail)));
  const updated = updateConversationMemory(memory, "Would you like a warm towel?", "I would like some privacy.");
  assert(updated.some((item) => item.kind === "preference" && /privacy/.test(item.detail)));
  assert(updated.some((item) => item.kind === "student_detail" && /warm towel/.test(item.detail)));
});

test("memory follows its session and clearing removes it", async () => {
  const seen: MemoryItem[][] = [];
  const app = express();
  app.use(express.json());
  app.use("/api/sessions", createConversationRouter(async (_history, text, memory) => {
    seen.push([...memory]);
    return {
      reply: "I would like some privacy.",
      memory: text.includes("warm towel")
        ? [{ kind: "student_detail", detail: "Student offered a warm towel" },
           { kind: "preference", detail: "Margaret wants privacy" }]
        : [...memory],
      behaviour: emptyBehaviour(),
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
    assert.equal(response.status, 201);
    return await response.json() as { session: { memory: MemoryItem[]; messages: unknown[] } };
  }
  try {
    const first = await create();
    const second = await create();
    await send(first, "I can bring a warm towel.");
    const recalled = await send(first, "What did I offer to bring?");
    assert.equal(seen[1]?.[0]?.detail, "Student offered a warm towel");
    assert.equal(recalled.session.memory[1]?.kind, "preference");
    await send(second, "Hello.");
    assert.deepEqual(seen[2], []);
    const cleared = await fetch(`${base}/${first}/history`, { method: "DELETE" });
    assert.equal(cleared.status, 200);
    const state = await cleared.json() as { memory: MemoryItem[]; messages: unknown[] };
    assert.deepEqual(state.memory, []);
    assert.deepEqual(state.messages, []);
    await send(first, "Hello again.");
    assert.deepEqual(seen[3], []);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("memory removes duplicates and bounds entries", () => {
  const entries: MemoryItem[] = Array.from({ length: 20 }, (_, i) => ({
    kind: "concern", detail: `Concern ${i}`,
  }));
  assert.equal(compactMemory([entries[0]!, ...entries]).length, 16);
});

test("clearing history discards a reply already being generated", async () => {
  let finish!: () => void;
  let begin!: () => void;
  const started = new Promise<void>((resolve) => { begin = resolve; });
  const app = express();
  app.use(express.json());
  app.use("/api/sessions", createConversationRouter(async () => {
    begin();
    await new Promise<void>((resolve) => { finish = resolve; });
    return { reply: "I would like privacy.", memory: [{ kind: "preference", detail: "Privacy" }], behaviour: emptyBehaviour() };
  }));
  app.use("/api/sessions", sessionRouter);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}/api/sessions`;
  try {
    const created = await fetch(base, { method: "POST" });
    const { id } = await created.json() as { id: string };
    const reply = fetch(`${base}/${id}/conversation`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: '{"text":"Hello"}',
    });
    await started;
    await fetch(`${base}/${id}/history`, { method: "DELETE" });
    finish();
    assert.equal((await reply).status, 409);
    const state = await (await fetch(`${base}/${id}`)).json() as { memory: unknown[]; messages: unknown[] };
    assert.deepEqual(state.memory, []);
    assert.deepEqual(state.messages, []);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
