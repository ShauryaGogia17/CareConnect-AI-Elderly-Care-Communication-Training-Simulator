import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { ChatMessage } from "@/lib/mock-data";
import type { SessionStatus } from "./use-simulation";

function selectVoice(voices: SpeechSynthesisVoice[]) {
  const english = voices.filter((voice) => /^en(?:-|_)/i.test(voice.lang));
  const preferred = english.filter((voice) => /^en[-_]GB/i.test(voice.lang));
  const natural = /natural|samantha|serena|karen|aria|susan|hazel|libby|sonia|jenny|female/i;
  return preferred.find((voice) => natural.test(voice.name)) ??
    english.find((voice) => natural.test(voice.name)) ??
    preferred[0] ?? english[0];
}

export function useSpeechOutput(messages: ChatMessage[], status: SessionStatus) {
  const [muted, setMuted] = useState(false);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const lastSeen = useRef<number | null>(null);
  const generation = useRef(0);
  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);
  const supported = typeof window !== "undefined" && "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance === "function";

  const stop = useCallback(() => {
    generation.current++;
    if (watchdog.current) clearTimeout(watchdog.current);
    watchdog.current = null;
    if (utterance.current) {
      utterance.current.onstart = null;
      utterance.current.onend = null;
      utterance.current.onerror = null;
    }
    utterance.current = null;
    if (supported) window.speechSynthesis.cancel();
    setPlayingId(null);
  }, [supported]);

  const play = useCallback((message: ChatMessage) => {
    if (muted) return;
    if (!supported) {
      toast.info("Speech playback is unavailable in this browser. You can read Margaret's response.");
      return;
    }
    stop();
    const current = generation.current;
    const speech = new window.SpeechSynthesisUtterance(message.text);
    const voice = selectVoice(window.speechSynthesis.getVoices());
    if (voice) speech.voice = voice;
    speech.lang = voice?.lang ?? "en-GB";
    speech.rate = 0.9;
    speech.pitch = 1;
    utterance.current = speech;
    const finish = () => {
      if (generation.current !== current) return;
      if (watchdog.current) clearTimeout(watchdog.current);
      watchdog.current = null;
      utterance.current = null;
      setPlayingId(null);
    };
    speech.onstart = () => {
      if (generation.current !== current) return;
      if (watchdog.current) clearTimeout(watchdog.current);
      watchdog.current = null;
      setPlayingId(message.id);
    };
    speech.onend = finish;
    speech.onerror = () => {
      if (generation.current !== current) return;
      finish();
      toast.info("Speech playback failed. You can still read Margaret's response.");
    };
    try {
      watchdog.current = setTimeout(() => {
        if (generation.current !== current) return;
        stop();
        toast.info("Speech playback could not start. You can still read Margaret's response.");
      }, 10000);
      window.speechSynthesis.speak(speech);
    } catch {
      finish();
      toast.info("Speech playback is unavailable. You can still read Margaret's response.");
    }
  }, [muted, supported, stop]);

  useEffect(() => {
    const latest = [...messages].reverse().find((message) => message.sender === "margaret");
    const isNew = latest && latest.id !== lastSeen.current;
    lastSeen.current = latest?.id ?? null;
    if (status !== "active") {
      stop();
    } else if (isNew && !muted && supported) {
      play(latest);
    }
  }, [messages, status, muted, supported, play, stop]);

  useEffect(() => () => {
    generation.current++;
    if (watchdog.current) clearTimeout(watchdog.current);
    if (supported) window.speechSynthesis.cancel();
  }, [supported]);

  const toggleMute = () => {
    if (!muted) stop();
    setMuted((value) => !value);
  };
  return { muted, playingId, supported, play, stop, toggleMute };
}
