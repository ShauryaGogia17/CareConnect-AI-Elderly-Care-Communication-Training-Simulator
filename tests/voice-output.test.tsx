import React from "react";
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost" });
Object.assign(globalThis, {
  window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement,
  Event: dom.window.Event, EventTarget: dom.window.EventTarget, CustomEvent: dom.window.CustomEvent, Node: dom.window.Node,
  Element: dom.window.Element, MutationObserver: dom.window.MutationObserver,
  HTMLInputElement: dom.window.HTMLInputElement, getComputedStyle: dom.window.getComputedStyle,
  IS_REACT_ACT_ENVIRONMENT: true,
});
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });
dom.window.HTMLElement.prototype.scrollTo = () => {};

class Utterance {
  text: string;
  lang = "";
  rate = 1;
  pitch = 1;
  voice: unknown = null;
  onstart: (() => void) | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(text: string) { this.text = text; }
}
const spoken: Utterance[] = [];
let cancellations = 0;
const synth = {
  getVoices: () => [
    { name: "English Male", lang: "en-US" },
    { name: "Samantha Natural", lang: "en-GB" },
  ],
  speak: (speech: Utterance) => { spoken.push(speech); },
  cancel: () => { cancellations++; },
};
function enableSpeech() {
  Object.assign(dom.window, { SpeechSynthesisUtterance: Utterance, speechSynthesis: synth });
}
enableSpeech();
const { render, screen, fireEvent, act, cleanup, waitFor } = await import("@testing-library/react");
const { ChatPanel } = await import("../src/components/simulation/ChatPanel");
const { useSimulation } = await import("../src/hooks/use-simulation");

afterEach(() => {
  cleanup();
  spoken.length = 0;
  cancellations = 0;
  enableSpeech();
});
const message = (id: number, text: string) => ({ id, sender: "margaret" as const, text, time: "10:00" });
const props = {
  status: "active" as const, typing: false, onStart() {}, onTogglePause() {}, onEnd() {},
  onSend: (_text: string) => true,
};

test("automatic speech, replacement, mute and replay use the visible text", () => {
  const view = render(<ChatPanel {...props} messages={[message(1, "Good morning.")]} />);
  assert.equal(spoken[0]?.text, "Good morning.");
  assert.equal((spoken[0]?.voice as { name: string }).name, "Samantha Natural");
  act(() => spoken[0]?.onstart?.());
  assert(screen.getByText("Margaret is speaking"));
  const lateEnd = spoken[0]?.onend;
  view.rerender(<ChatPanel {...props} messages={[message(1, "Good morning."), message(2, "I would prefer to wait.")]} />);
  assert.equal(spoken[1]?.text, "I would prefer to wait.");
  assert(cancellations > 0);
  act(() => spoken[1]?.onstart?.());
  act(() => lateEnd?.());
  assert(screen.getByText("Margaret is speaking"));
  fireEvent.click(screen.getByRole("button", { name: "Mute Margaret" }));
  assert(screen.getByRole("button", { name: "Unmute Margaret" }));
  view.rerender(<ChatPanel {...props} messages={[message(1, "Good morning."), message(2, "I would prefer to wait."), message(3, "Thank you.")] } />);
  assert.equal(spoken.length, 2);
  fireEvent.click(screen.getByRole("button", { name: "Unmute Margaret" }));
  assert.equal(spoken.length, 2);
  fireEvent.click(screen.getAllByRole("button", { name: "Play Margaret's message" })[2]!);
  assert.equal(spoken[2]?.text, "Thank you.");
  act(() => spoken[2]?.onstart?.());
  act(() => spoken[2]?.onend?.());
  assert.equal(screen.queryByText("Margaret is speaking"), null);
});

test("unsupported synthesis leaves responses readable", () => {
  Reflect.deleteProperty(dom.window, "SpeechSynthesisUtterance");
  render(<ChatPanel {...props} messages={[message(4, "I can read this.")]}/>);
  assert(screen.getByText("I can read this."));
  assert((screen.getByRole("button", { name: "Play Margaret's message" }) as HTMLButtonElement).disabled);
});

test("session flow displays and speaks the same backend response", async () => {
  const originalFetch = globalThis.fetch;
  const requests: { url: string; body?: string }[] = [];
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    requests.push({ url, body: init?.body as string | undefined });
    const data = url.endsWith("/conversation")
      ? { reply: "I would like a warm towel, please.", session: { id: "test", memory: [] } }
      : { id: "test", memory: [] };
    return new Response(JSON.stringify(data), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  function Session() {
    const sim = useSimulation();
    return <ChatPanel status={sim.status} messages={sim.messages} typing={sim.typing}
      onStart={sim.start} onTogglePause={sim.togglePause} onEnd={sim.end} onSend={sim.send} />;
  }
  try {
    render(<Session />);
    fireEvent.click(screen.getByRole("button", { name: "Start Simulation" }));
    const input = screen.getByRole("textbox", { name: "Your message to Margaret" });
    fireEvent.change(input, { target: { value: "Would you like a warm towel?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => assert(screen.getByText("I would like a warm towel, please.")));
    await waitFor(() => assert.equal(spoken.at(-1)?.text, "I would like a warm towel, please."));
    assert(requests.some((request) => request.url === "/api/sessions/test/conversation" &&
      request.body === '{"text":"Would you like a warm towel?"}'));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("live Groq conversation is displayed and passed to speech synthesis", {
  skip: process.env.LIVE_TTS_TEST !== "1" ? "Live test is opt in" : false,
}, async () => {
  assert(process.env.GROQ_API_KEY, "GROQ_API_KEY is required for the live test");
  const { spawn } = await import("node:child_process");
  const { once } = await import("node:events");
  const child = spawn(process.execPath, ["--import", "tsx", "--input-type=module", "-e",
    "import { app } from './server/app.ts'; const server = app.listen(0, '127.0.0.1', () => console.log(server.address().port));"
  ], { stdio: ["ignore", "pipe", "pipe"], env: process.env });
  const [chunk] = await once(child.stdout!, "data") as [Buffer];
  const port = Number(chunk.toString().trim());
  assert(port > 0, "Backend did not start");
  const base = `http://127.0.0.1:${port}`;
  const originalFetch = globalThis.fetch;
  let reply = "";
  let failure = "";
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const response = await originalFetch(url.startsWith("/") ? base + url : input, init);
    if (url.endsWith("/conversation") && !response.ok) failure = `Conversation HTTP ${response.status}`;
    if (url.endsWith("/conversation") && response.ok) {
      reply = (await response.clone().json() as { reply: string }).reply;
    }
    return response;
  };
  function Session() {
    const sim = useSimulation();
    return <ChatPanel status={sim.status} messages={sim.messages} typing={sim.typing}
      onStart={sim.start} onTogglePause={sim.togglePause} onEnd={sim.end} onSend={sim.send} />;
  }
  try {
    render(<Session />);
    fireEvent.click(screen.getByRole("button", { name: "Start Simulation" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Your message to Margaret" }), {
      target: { value: "Good morning Margaret. May I sit with you?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => assert(reply.length > 0 || failure), { timeout: 45000 });
    assert.equal(failure, "");
    await waitFor(() => assert.equal(spoken.at(-1)?.text, reply), { timeout: 5000 });
    assert(screen.getByText(reply));
  } finally {
    globalThis.fetch = originalFetch;
    cleanup();
    child.kill();
    await once(child, "exit");
  }
});

test("wellbeing pause stops speech and offers restart or end", async () => {
  const originalFetch = globalThis.fetch;
  let sessionCount = 0;
  const requests: string[] = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    requests.push(url);
    const data = url === "/api/sessions"
      ? { id: `session-${++sessionCount}`, memory: [] }
      : url.endsWith("/conversation")
        ? { escalation: { message: "Let's pause. Please speak with your trainer or supervisor." }, session: { id: "session-1", memory: [] } }
        : { id: "session-1", memory: [] };
    return new Response(JSON.stringify(data), { status: 200 });
  };
  function Session() {
    const sim = useSimulation();
    return <ChatPanel status={sim.status} messages={sim.messages} typing={sim.typing}
      wellbeingPaused={sim.wasEscalated} onStart={sim.start} onTogglePause={sim.togglePause}
      onEnd={sim.end} onSend={sim.send} />;
  }
  try {
    render(<Session />);
    fireEvent.click(screen.getByRole("button", { name: "Start Simulation" }));
    const input = screen.getByRole("textbox", { name: "Your message to Margaret" }) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "I'm having a panic attack." } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => assert(screen.getByText(/Please speak with your trainer or supervisor/)));
    assert(input.disabled);
    assert((screen.getByRole("button", { name: "Play Margaret's message" }) as HTMLButtonElement).disabled);
    assert(screen.getByRole("button", { name: "Restart Simulation" }));
    fireEvent.click(screen.getByRole("button", { name: "End Session" }));
    fireEvent.click(screen.getByRole("button", { name: "End session" }));
    await waitFor(() => assert(screen.getByRole("button", { name: "Restart Simulation" })));
    fireEvent.click(screen.getByRole("button", { name: "Restart Simulation" }));
    await waitFor(() => assert(!(screen.getByRole("textbox") as HTMLInputElement).disabled));
    assert.equal(sessionCount, 2);
    assert(requests.includes("/api/sessions/session-1/end"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
