import React from "react";
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { evaluationCategories, type SessionEvaluation } from "../shared/evaluation";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost" });
Object.assign(globalThis, {
  window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage,
  HTMLElement: dom.window.HTMLElement, Event: dom.window.Event, Node: dom.window.Node,
  Element: dom.window.Element, MutationObserver: dom.window.MutationObserver,
  getComputedStyle: dom.window.getComputedStyle, IS_REACT_ACT_ENVIRONMENT: true,
});
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });
const { render, screen, fireEvent, waitFor, cleanup, act } = await import("@testing-library/react");
const { FeedbackDashboard } = await import("../src/components/simulation/FeedbackDashboard");
const { useSimulation } = await import("../src/hooks/use-simulation");

afterEach(() => { cleanup(); localStorage.clear(); });
const evaluation: SessionEvaluation = {
  categories: Object.fromEntries(evaluationCategories.map(({ key }) => [key, {
    score: 8, explanation: "The student respected the choice.",
    evidence: [{ turn: 1, text: "We can wait." }], suggestion: "Ask about comfort.",
  }])) as SessionEvaluation["categories"],
  overall: 80, strengths: ["Respected refusal"], improvements: ["Explore comfort"],
  summaries: {
    communication: { text: "The student spoke calmly. They allowed Margaret to choose.", evidence: [{ turn: 1, text: "We can wait." }] },
    consent: { text: "The student respected her choice. They did not pressure her.", evidence: [{ turn: 1, text: "We can wait." }] },
    dignity: { text: "The student preserved her control. They respected her wish to wait.", evidence: [{ turn: 1, text: "We can wait." }] },
  },
  recommendations: ["Ask permission", "Reflect feelings", "Offer choices"], assessment: "Respectful practice.",
};

test("ending loads actual feedback, displays all categories and saves the computed score", async () => {
  const original = globalThis.fetch;
  let endCalls = 0;
  globalThis.fetch = async (input) => {
    const url = String(input);
    const data = url.endsWith("/end")
      ? (++endCalls, { id: "session", evaluationStatus: "ready", evaluation })
      : url.endsWith("/conversation")
        ? { reply: "Thank you.", session: { id: "session", memory: [] } }
        : { id: "session", memory: [] };
    return new Response(JSON.stringify(data), { status: 200 });
  };
  function Harness() {
    const sim = useSimulation();
    return <>
      <button onClick={sim.start}>Start</button>
      <button onClick={() => void sim.send("We can wait.")}>Send</button>
      <button onClick={sim.end}>End</button>
      <FeedbackDashboard feedback={sim.feedback} status={sim.feedbackStatus}
        ended={sim.status === "ended"} onRetry={sim.retryFeedback} />
    </>;
  }
  try {
    render(<Harness />);
    assert(screen.getByText("Your feedback will appear here"));
    fireEvent.click(screen.getByText("Start"));
    await act(async () => { fireEvent.click(screen.getByText("Send")); });
    fireEvent.click(screen.getByText("End"));
    await screen.findByText("Overall score");
    assert(screen.getByText("Communication summary"));
    assert(screen.getByText("Consent summary"));
    assert(screen.getByText("Dignity summary"));
    for (const { title } of evaluationCategories) assert(screen.getByText(title));
    assert.equal(screen.getAllByText("Turn 1: “We can wait.”").length, 10);
    assert(screen.getByText("Respectful practice."));
    assert(screen.getByText("Ask permission"));
    assert.equal(JSON.parse(localStorage.getItem("careconnect-sessions")!)[0].score, 80);
    assert.equal(endCalls, 1);
    assert(!(screen.getByRole("button", { name: "Download Report" }) as HTMLButtonElement).disabled);
  } finally { globalThis.fetch = original; }
});

test("legacy history without a score is readable and illustrative history is labelled Sample", async () => {
  const { readSessions } = await import("../src/lib/session-store");
  localStorage.setItem("careconnect-sessions", JSON.stringify([
    { id: "old", patient: "Margaret", scenario: "Shower", date: "yesterday", duration: "2 min", status: "Completed" },
  ]));
  assert.equal(readSessions()[0]?.score, null);
  const { sessionHistory } = await import("../src/lib/mock-data");
  assert.equal(sessionHistory.every((record) => record.sample === true), true);
});

test("unassessed categories show text and no overall score", () => {
  const unassessed: SessionEvaluation = {
    ...evaluation,
    overall: null,
    categories: Object.fromEntries(evaluationCategories.map(({ key }) => [key, {
      ...evaluation.categories[key], score: null,
      explanation: "Not assessed. There was not enough evidence in the conversation.", evidence: [],
    }])) as SessionEvaluation["categories"],
  };
  render(<FeedbackDashboard feedback={unassessed} status="ready" ended onRetry={() => {}} />);
  assert.equal(screen.queryByText("Overall score"), null);
  assert.equal(screen.getAllByText("Not assessed").length, evaluationCategories.length);
});

test("failed evaluation offers retry and wellbeing pauses hide scores", async () => {
  let retries = 0;
  const view = render(<FeedbackDashboard feedback={null} status="failed" ended onRetry={() => retries++} />);
  fireEvent.click(screen.getByRole("button", { name: "Retry feedback" }));
  assert.equal(retries, 1);
  view.rerender(<FeedbackDashboard feedback={null} status="unavailable" ended onRetry={() => retries++} pausedForWellbeing />);
  await waitFor(() => assert(screen.getByText("Session paused for wellbeing")));
  assert.equal(screen.queryByText("Overall score"), null);
});
