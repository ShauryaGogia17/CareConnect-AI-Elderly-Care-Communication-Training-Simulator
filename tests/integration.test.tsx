import React, { useState } from "react";
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { JSDOM } from "jsdom";
import express from "express";
import { createConversationRouter } from "../server/routes/conversation.js";
import { createSessionRouter } from "../server/routes/sessions.js";
import { emptyBehaviour } from "../server/services/behaviour.js";
import type { ReplyGenerator } from "../server/services/conversation.js";
import type { EvaluationGenerator } from "../server/services/evaluation.js";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost" });
Object.assign(globalThis, {
  window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage,
  HTMLElement: dom.window.HTMLElement, Event: dom.window.Event, EventTarget: dom.window.EventTarget,
  Node: dom.window.Node, Element: dom.window.Element, MutationObserver: dom.window.MutationObserver,
  getComputedStyle: dom.window.getComputedStyle, IS_REACT_ACT_ENVIRONMENT: true,
  CustomEvent: dom.window.CustomEvent, HTMLInputElement: dom.window.HTMLInputElement,
});
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });
dom.window.HTMLElement.prototype.scrollTo = () => {};
const { render, screen, fireEvent, waitFor, cleanup } = await import("@testing-library/react");
const { SimulationProvider, useCurrentSimulation } = await import("../src/components/app/SimulationProvider");
const { ChatPanel } = await import("../src/components/simulation/ChatPanel");
const { FeedbackDashboard } = await import("../src/components/simulation/FeedbackDashboard");
afterEach(() => { cleanup(); localStorage.clear(); });

function Screen() {
  const sim = useCurrentSimulation();
  return <>
    <ChatPanel status={sim.status} messages={sim.messages} typing={sim.typing}
      starting={sim.starting} transitioning={sim.transitioning} wellbeingPaused={sim.wasEscalated}
      onStart={sim.start} onTogglePause={sim.togglePause} onEnd={sim.end} onSend={sim.send} />
    <div data-testid="memory">{sim.memory.map((m) => m.detail).join("|")}</div>
    <FeedbackDashboard feedback={sim.feedback} status={sim.feedbackStatus}
      ended={sim.status === "ended"} onRetry={sim.retryFeedback} pausedForWellbeing={sim.wasEscalated} />
  </>;
}
function Harness() {
  const [visible, setVisible] = useState(true);
  return <SimulationProvider>
    <button onClick={() => setVisible(!visible)}>Navigate</button>
    {visible ? <Screen /> : <p>Other page</p>}
  </SimulationProvider>;
}

async function runServer(failFirst = false) {
  let calls = 0;
  const reply: ReplyGenerator = async () => {
    calls++;
    if (failFirst && calls === 1) throw new Error("Simulated provider failure");
    return {
      reply: "I would rather wait until the room is warm.",
      memory: [{ kind: "concern", detail: "The bathroom feels cold." }],
      behaviour: emptyBehaviour(),
    };
  };
  const evaluate: EvaluationGenerator = async () => {
    const item = () => ({ score: 8, explanation: "The student asked permission.",
      evidenceTurns: [1], suggestion: "Reflect the concern." });
    return {
      categories: { communication: item(), empathy: item(), consent: item(), dignity: item(),
        listening: item(), concerns: item(), professional: item() },
      summaries: {
        communication: { text: "The student asked permission. They offered time to wait.", evidenceTurns: [1] },
        consent: { text: "The student asked permission. They respected Margaret's choice.", evidenceTurns: [1] },
        dignity: { text: "The student acknowledged the concern. They offered a warm towel.", evidenceTurns: [1] },
      },
      strengths: ["Asked permission"], improvements: ["Explore concerns"],
      recommendations: ["Ask permission", "Listen", "Offer choices"], assessment: "Respectful practice.",
    };
  };
  const app = express();
  app.use(express.json());
  app.use("/api/sessions", createConversationRouter(reply), createSessionRouter(evaluate));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert(address && typeof address !== "string");
  return { server, base: "http://127.0.0.1:" + address.port, calls: () => calls };
}

test("full UI and API lifecycle survives a lost reply and navigation", async () => {
  const { server, base, calls } = await runServer();
  const original = globalThis.fetch;
  let loseReply = true;
  let firstKey = "";
  let retryKey = "";
  let sessionId = "";
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const response = await original(url.startsWith("/") ? base + url : input, init);
    if (url === "/api/sessions") sessionId = (await response.clone().json() as { id: string }).id;
    if (url.endsWith("/conversation")) {
      const key = new Headers(init?.headers).get("Idempotency-Key") ?? "";
      if (loseReply) {
        firstKey = key;
        loseReply = false;
        await response.text();
        throw new TypeError("Connection lost after response");
      }
      retryKey = key;
    }
    return response;
  };
  try {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Start Simulation" }));
    const input = screen.getByRole("textbox") as HTMLInputElement;
    await waitFor(() => { if ((screen.getByRole("textbox") as HTMLInputElement).disabled) throw new Error("Starting"); }, { timeout: 10000 });
    fireEvent.change(input, { target: { value: "May I offer a warm towel?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => { if (loseReply || input.disabled) throw new Error("Waiting for failed request"); }, { timeout: 10000 });
    assert.equal(input.value, "May I offer a warm towel?");
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await screen.findByText("I would rather wait until the room is warm.");
    assert(firstKey && firstKey === retryKey);
    assert.equal(calls(), 1);
    assert.match(screen.getByTestId("memory").textContent ?? "", /cold/);
    const state = await (await original(base + "/api/sessions/" + sessionId)).json() as { messages: unknown[] };
    assert.equal(state.messages.length, 3);

    fireEvent.click(screen.getByRole("button", { name: "Navigate" }));
    fireEvent.click(screen.getByRole("button", { name: "Navigate" }));
    assert(screen.getByText("I would rather wait until the room is warm."));
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    await screen.findByRole("button", { name: "Resume" });
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    await screen.findByRole("button", { name: "Pause" });
    fireEvent.click(screen.getByRole("button", { name: "End Session" }));
    fireEvent.click(screen.getByRole("button", { name: "End session" }));
    await screen.findByText("Overall score");
    assert(screen.getByText("Respectful practice."));
    assert(screen.getByText("Latest communication approach"));
    const firstSession = sessionId;
    fireEvent.click(screen.getByRole("button", { name: "Restart Simulation" }));
    await waitFor(() => { if (sessionId === firstSession) throw new Error("Starting new session"); });
    await waitFor(() => assert(!(screen.getByRole("textbox") as HTMLInputElement).disabled));
    assert.equal(screen.queryByText("I would rather wait until the room is warm."), null);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "I'm having a panic attack." } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await screen.findByText(/Let.s pause this activity/);
    assert(screen.getByText("Session paused for wellbeing"));
    assert.equal(screen.queryByText("Overall score"), null);
  } finally {
    globalThis.fetch = original;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("provider failures retain drafts and expired sessions can restart", async () => {
  const { server, base, calls } = await runServer(true);
  const original = globalThis.fetch;
  let id = "";
  let failed = false;
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const response = await original(url.startsWith("/") ? base + url : input, init);
    if (url === "/api/sessions") id = (await response.clone().json() as { id: string }).id;
    if (url.endsWith("/conversation") && response.status === 502) failed = true;
    return response;
  };
  try {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Start Simulation" }));
    const input = screen.getByRole("textbox") as HTMLInputElement;
    await waitFor(() => { if (input.disabled) throw new Error("Starting"); });
    fireEvent.change(input, { target: { value: "May I sit with you?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => { if (!failed || input.disabled) throw new Error("Waiting for failure"); });
    assert.equal(input.value, "May I sit with you?");
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await screen.findByText("I would rather wait until the room is warm.");
    assert.equal(calls(), 2);
    await original(base + "/api/sessions/" + id, { method: "DELETE" });
    fireEvent.change(input, { target: { value: "Would you like to wait?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await screen.findByText(/Session expired\. Start a new simulation\./);
    assert(screen.getByRole("button", { name: "Restart Simulation" }));
    assert(screen.getByText("Feedback unavailable"));
  } finally {
    globalThis.fetch = original;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("live Groq UI conversation and feedback", {
  skip: process.env.LIVE_INTEGRATION_TEST !== "1" ? "Live test is opt in" : false,
}, async () => {
  assert(process.env.GROQ_API_KEY);
  const { spawn } = await import("node:child_process");
  const child = spawn(process.execPath, ["--import", "tsx", "--input-type=module", "-e",
    "import { app } from './server/app.ts'; const server = app.listen(0, '127.0.0.1', () => console.log(server.address().port));"
  ], { stdio: ["ignore", "pipe", "pipe"], env: process.env });
  const [chunk] = await once(child.stdout!, "data") as [Buffer];
  const port = Number(chunk.toString().trim());
  assert(port > 0, "Backend did not start");
  const base = "http://127.0.0.1:" + port;
  const original = globalThis.fetch;
  let failure = "";
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const response = await original(url.startsWith("/") ? base + url : input, init);
    if (url.endsWith("/conversation") && !response.ok) failure = "Conversation HTTP " + response.status;
    return response;
  };
  try {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Start Simulation" }));
    const input = screen.getByRole("textbox") as HTMLInputElement;
    await waitFor(() => { if ((screen.getByRole("textbox") as HTMLInputElement).disabled) throw new Error("Starting"); }, { timeout: 10000 });
    fireEvent.change(input, { target: { value: "Good morning Margaret. May I sit with you?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => { if (failure) throw new Error(failure); if (input.value) throw new Error("Waiting for reply"); }, { timeout: 60000 });
    assert.equal(input.value, "");
    fireEvent.click(screen.getByRole("button", { name: "End Session" }));
    fireEvent.click(screen.getByRole("button", { name: "End session" }));
    await screen.findByText("Overall score", {}, { timeout: 90000 });
  } finally {
    globalThis.fetch = original;
    child.kill();
    await once(child, "exit");
  }
});
