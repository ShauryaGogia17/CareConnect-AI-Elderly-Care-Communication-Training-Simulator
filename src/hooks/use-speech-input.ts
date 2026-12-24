import { useEffect, useRef, useState } from "react";

export type SpeechState = "idle" | "requesting" | "listening" | "processing";

interface RecognitionResult {
  readonly length: number;
  readonly [index: number]: { transcript: string };
}
interface RecognitionEvent {
  readonly results: {
    readonly length: number;
    readonly [index: number]: RecognitionResult;
  };
}
interface RecognitionErrorEvent { error: string }

export interface BrowserRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionConstructor = new () => BrowserRecognition;

function recognitionConstructor(): RecognitionConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const browser = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

function errorMessage(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access was denied. Allow it in your browser settings or type your message.";
    case "audio-capture":
      return "No microphone was found. Check your microphone or type your message.";
    case "no-speech":
      return "No speech was detected. Try again or type your message.";
    case "network":
      return "Speech recognition could not connect. Try again or type your message.";
    case "aborted":
      return "Voice input was stopped.";
    default:
      return "Speech recognition failed. Try again or type your message.";
  }
}

export function useSpeechInput(
  enabled: boolean,
  onTranscript: (text: string) => void,
  onError: (message: string) => void,
) {
  const [state, setState] = useState<SpeechState>("idle");
  const recognition = useRef<BrowserRecognition | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const callbacks = useRef({ onTranscript, onError });
  callbacks.current = { onTranscript, onError };

  function dispose() {
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = null;
    const current = recognition.current;
    recognition.current = null;
    if (current) {
      current.onstart = null;
      current.onresult = null;
      current.onerror = null;
      current.onend = null;
      try { current.abort(); } catch { /* Already stopped. */ }
    }
  }

  useEffect(() => {
    if (!enabled) {
      dispose();
      setState("idle");
    }
    return () => dispose();
  }, [enabled]);

  function toggle(draft: string) {
    if (!enabled) return;
    const current = recognition.current;
    if (current) {
      if (state === "requesting") {
        dispose();
        setState("idle");
      } else if (state === "listening") {
        setState("processing");
        try {
          current.stop();
          if (recognition.current === current) {
            timeout.current = setTimeout(() => {
              dispose();
              setState("idle");
              callbacks.current.onError("Speech recognition stopped responding. Review your text or try again.");
            }, 5000);
          }
        } catch {
          dispose();
          setState("idle");
        }
      }
      return;
    }

    const Constructor = recognitionConstructor();
    if (!Constructor) {
      callbacks.current.onError("Speech recognition is unavailable in this browser. Please type your message or use a supported browser.");
      return;
    }
    let instance: BrowserRecognition;
    try {
      instance = new Constructor();
      instance.lang = "en-US";
      instance.continuous = true;
      instance.interimResults = true;
      recognition.current = instance;
      const prefix = draft.trimEnd();
      instance.onstart = () => {
        if (recognition.current === instance) setState("listening");
      };
      instance.onresult = (event) => {
        if (recognition.current !== instance) return;
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (result?.[0]?.transcript) parts.push(result[0].transcript.trim());
        }
        const transcript = parts.filter(Boolean).join(" ");
        callbacks.current.onTranscript([prefix, transcript].filter(Boolean).join(" "));
      };
      instance.onerror = (event) => {
        if (recognition.current !== instance) return;
        dispose();
        setState("idle");
        callbacks.current.onError(errorMessage(event.error));
      };
      instance.onend = () => {
        if (recognition.current !== instance) return;
        dispose();
        setState("idle");
      };
      setState("requesting");
      instance.start();
    } catch {
      dispose();
      setState("idle");
      callbacks.current.onError("Could not start the microphone. Please try again or type your message.");
    }
  }

  return { state, toggle, supported: Boolean(recognitionConstructor()) };
}
