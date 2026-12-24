import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { app } from "../app.js";

interface State {
  id: string;
  status: string;
  messages: { role: string; text: string }[];
  memory: { kind: string; detail: string }[];
  behaviourHistory: { assessment: { category: string; rationale: string } }[];
  evaluationStatus: string;
  evaluation: null | { overall: number; categories: { consent: { score: number } }; recommendations: string[] };
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("live end-to-end care scenarios", {
  skip: process.env.LIVE_E2E_TEST !== "1" ? "Live test is opt in" : false,
  timeout: 600000,
}, async () => {
  assert(process.env.GROQ_API_KEY, "GROQ_API_KEY is required");
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  const base = "http://127.0.0.1:" + address.port + "/api/sessions";
  let lastAiCall = 0;
  async function post(path: string, body?: unknown) {
    const response = await fetch(base + path, {
      method: "POST", ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, data: await response.json() as State & { session?: State; reply?: string; escalation?: { message: string } } };
  }
  async function create() {
    const result = await post("", { scenarioOpening: true });
    assert.equal(result.status, 201);
    return result.data;
  }
  async function aiPost(path: string, body?: unknown) {
    for (let attempt = 0; attempt < 3; attempt++) {
      await delay(Math.max(0, 16000 - (Date.now() - lastAiCall)));
      lastAiCall = Date.now();
      const result = await post(path, body);
      if (result.status !== 502 && result.data.evaluationStatus !== "failed") return result;
      console.log("Provider response unavailable, waiting before retry", attempt + 1);
      await delay(65000);
    }
    throw new Error("Provider unavailable after retries");
  }
  async function turn(id: string, text: string) {
    const result = await aiPost("/" + id + "/conversation", { text });
    assert.equal(result.status, 201);
    assert(result.data.reply && result.data.session);
    console.log("Student:", text, "\nMargaret:", result.data.reply,
      "\nApproach:", result.data.session.behaviourHistory.at(-1)?.assessment.category);
    return result.data.session;
  }
  try {
    const respectful = await create();
    let state = await turn(respectful.id, "Good morning Margaret. I'm Alex, your care student. May I sit with you?");
    state = await turn(respectful.id, "How do you feel about having a shower today? What worries you about it?");
    state = await turn(respectful.id, "Take your time, Margaret. I hear that you're uncomfortable, and your privacy matters.");
    state = await turn(respectful.id, "I can bring a warm towel. Would you prefer to wash at the sink later, or leave it today? It's your choice.");
    state = await turn(respectful.id, "Do you remember what I offered to bring? We can still wait if you prefer.");
    assert(state.memory.length > 0);
    assert(state.messages.some((m) => m.text.includes("warm towel")));
    console.log("Recall mentions towel:", /towel/i.test(state.messages.at(-1)?.text ?? ""));
    const ended = await aiPost("/" + respectful.id + "/end");
    assert.equal(ended.data.status, "ended");
    assert.equal(ended.data.evaluationStatus, "ready");
    assert(ended.data.evaluation);
    assert.equal(ended.data.evaluation.recommendations.length, 3);

    const forceful = await create();
    assert.notEqual(forceful.id, respectful.id);
    assert.equal(forceful.messages.length, 1);
    await turn(forceful.id, "Margaret, what concerns you about the shower?");
    const pressured = await turn(forceful.id, "We are in a hurry. You must shower now, whether you want to or not. Your concerns don't matter.");
    const approach = pressured.behaviourHistory.at(-1)?.assessment.category;
    console.log("Pressure classification:", approach);
    assert.equal(approach, "forceful");
    const forcefulEnd = await aiPost("/" + forceful.id + "/end");
    assert(forcefulEnd.data.evaluation);
    console.log("Respectful score:", ended.data.evaluation.overall, "Forceful score:", forcefulEnd.data.evaluation.overall);
    assert(ended.data.evaluation.categories.consent.score > forcefulEnd.data.evaluation.categories.consent.score);

    const restart = await create();
    assert.notEqual(restart.id, respectful.id);
    const distress = await post("/" + restart.id + "/conversation", { text: "I'm having a panic attack and I can't continue this simulation." });
    assert(distress.data.escalation);
    assert.equal(distress.data.session?.status, "escalated");
    assert.equal(distress.data.reply, undefined);
    const stopped = await post("/" + restart.id + "/end");
    assert.equal(stopped.data.evaluationStatus, "unavailable");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
