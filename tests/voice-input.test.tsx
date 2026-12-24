import React from "react";
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost" });
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  HTMLElement: dom.window.HTMLElement,
  Event: dom.window.Event,
  IS_REACT_ACT_ENVIRONMENT: true,
});
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true });
dom.window.HTMLElement.prototype.scrollTo = () => {};

class FakeRecognition {
  static latest: FakeRecognition;
  lang = "";
  continuous = false;
  interimResults = false;
  onstart: (() => void) | null = null;
  onresult: ((event: { results: { length: number; [index: number]: { length: number; [index: number]: { transcript: string } } } }) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  stopped = false;
  aborted = false;
  constructor() { FakeRecognition.latest = this; }
  start() {}
  stop() { this.stopped = true; }
  abort() { this.aborted = true; }
  result(...words: string[]) {
    this.onresult?.({ results: Object.assign(
      words.map((transcript) => ({ 0: { transcript }, length: 1 })),
      { length: words.length },
    ) });
  }
}
function enableRecognition() {
  Object.assign(dom.window, { SpeechRecognition: FakeRecognition });
}
enableRecognition();

const { render, screen, fireEvent, act, cleanup } = await import("@testing-library/react");
const { ChatPanel } = await import("../src/components/simulation/ChatPanel");
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(dom.window, "SpeechRecognition");
  enableRecognition();
});

function props(onSend = (_text: string) => true) {
  return { status: "active" as const, messages: [], typing: false,
    onStart() {}, onTogglePause() {}, onEnd() {}, onSend };
}

test("microphone listens, transcribes, stops, allows edits and sends", () => {
  const sent: string[] = [];
  render(<ChatPanel {...props((text) => { sent.push(text); return true; })} />);
  fireEvent.click(screen.getByRole("button", { name: "Start voice recording" }));
  const mic = FakeRecognition.latest;
  assert(screen.getByText("Requesting microphone…"));
  act(() => mic.onstart?.());
  assert(screen.getByText("Listening…"));
  act(() => mic.result("Good morning", "Margaret"));
  const input = screen.getByRole("textbox", { name: "Your message to Margaret" }) as HTMLInputElement;
  assert.equal(input.value, "Good morning Margaret");
  assert(input.disabled);
  fireEvent.click(screen.getByRole("button", { name: "Stop recording" }));
  assert(mic.stopped);
  assert(screen.getByText("Processing speech…"));
  act(() => mic.onend?.());
  assert(!input.disabled);
  fireEvent.change(input, { target: { value: "Good morning, Margaret." } });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  assert.deepEqual(sent, ["Good morning, Margaret."]);
  assert.equal(input.value, "");
});

test("permission and recognition errors return to text input", () => {
  render(<ChatPanel {...props()} />);
  for (const error of ["not-allowed", "audio-capture", "no-speech", "network"]) {
    fireEvent.click(screen.getByRole("button", { name: "Start voice recording" }));
    act(() => FakeRecognition.latest.onerror?.({ error }));
    assert(screen.getByText("Voice ready"));
    assert(!(screen.getByRole("textbox") as HTMLInputElement).disabled);
  }
});

test("unsupported browsers retain text input", () => {
  Reflect.deleteProperty(dom.window, "SpeechRecognition");
  render(<ChatPanel {...props()} />);
  assert(screen.getByText("Voice unavailable"));
  fireEvent.click(screen.getByRole("button", { name: "Start voice recording" }));
  const input = screen.getByRole("textbox") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "Hello" } });
  assert.equal(input.value, "Hello");
});

test("pausing the session stops recognition and ignores late results", () => {
  const view = render(<ChatPanel {...props()} />);
  fireEvent.click(screen.getByRole("button", { name: "Start voice recording" }));
  const mic = FakeRecognition.latest;
  act(() => mic.onstart?.());
  view.rerender(<ChatPanel {...props()} status="paused" />);
  assert(mic.aborted);
  assert.equal(mic.onresult, null);
  assert((screen.getByRole("textbox") as HTMLInputElement).disabled);
});
