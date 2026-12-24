import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  openingLine, openingMemory, sampleConversation, patient,
  type ChatMessage, type MemoryItem, type Sender,
} from "@/lib/mock-data";
import { nowLabel } from "@/lib/simulation";
import type { EvaluationStatus, SessionEvaluation } from "../../shared/evaluation";
import { saveSession } from "@/lib/session-store";
import { changeAiSession, ConversationApiError, createAiSession, displayMemory, newTurnId, sendAiMessage } from "@/lib/conversation-api";

export type SessionStatus = "idle" | "active" | "paused" | "escalated" | "ended";

export function useSimulation() {
  const [status, setStatus] = useState<SessionStatus>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>(sampleConversation);
  const [memory, setMemory] = useState<MemoryItem[]>([]);
  const [typing, setTyping] = useState(false);
  const [starting, setStarting] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [wasEscalated, setWasEscalated] = useState(false);
  const [feedback, setFeedback] = useState<SessionEvaluation | null>(null);
  const [feedbackStatus, setFeedbackStatus] = useState<EvaluationStatus>("not_started");
  const saved = useRef(new Set<string>());
  const startedAt = useRef(0);
  const nextId = useRef(100);
  const generation = useRef(0);
  const sending = useRef(false);
  const attempt = useRef<{ text: string; id: string } | null>(null);
  const session = useRef<Promise<string | null>>(Promise.resolve(null));
  const changing = useRef(false);
  const startingRef = useRef(false);

  useEffect(() => () => { generation.current++; }, []);

  const make = useCallback((sender: Sender, text: string): ChatMessage => ({
    id: nextId.current++, sender, text, time: nowLabel(),
  }), []);

  const start = useCallback(() => {
    if (startingRef.current) return;
    startingRef.current = true;
    setStarting(true);
    const current = ++generation.current;
    if (status === "escalated") {
      void session.current.then((id) => id ? changeAiSession(id, "end") : undefined).catch(() => {});
    }
    setWasEscalated(false);
    setFeedback(null);
    setFeedbackStatus("not_started");
    startedAt.current = Date.now();
    sending.current = false;
    attempt.current = null;
    changing.current = false;
    session.current = createAiSession().then((result) => result.id).catch(() => {
      if (generation.current === current) {
        setStatus("idle");
        setTyping(false);
        setMessages(sampleConversation);
        setMemory([]);
        toast.error("Could not start the AI session. Check that the backend is running.");
      }
      return null;
    }).finally(() => {
      if (generation.current === current) {
        startingRef.current = false;
        setStarting(false);
      }
    });
    setTyping(false);
    setMemory([openingMemory]);
    setMessages([make("system", "Session started"), make("margaret", openingLine)]);
    setStatus("active");
  }, [make, status]);

  const expireSession = useCallback(() => {
    generation.current++;
    session.current = Promise.resolve(null);
    attempt.current = null;
    sending.current = false;
    changing.current = false;
    setTyping(false);
    setTransitioning(false);
    setStatus("ended");
    setFeedback(null);
    setFeedbackStatus("unavailable");
    setMessages((prev) => [...prev, make("system", "Session expired. Start a new simulation.")]);
    toast.error("This session is no longer available. Please restart the simulation.");
  }, [make]);

  const togglePause = useCallback(async () => {
    if (changing.current || sending.current || (status !== "active" && status !== "paused")) return;
    const action = status === "active" ? "pause" : "resume";
    const current = generation.current;
    changing.current = true;
    setTransitioning(true);
    try {
      const id = await session.current;
      if (!id || current !== generation.current) return;
      await changeAiSession(id, action);
      if (current !== generation.current) return;
      setStatus(action === "pause" ? "paused" : "active");
      toast(action === "pause" ? "Session paused" : "Session resumed");
    } catch (error) {
      if (current !== generation.current) return;
      if (error instanceof ConversationApiError && error.status === 404) {
        expireSession();
        return;
      }
      toast.error("Could not update the session. Please try again.");
    } finally {
      if (current === generation.current) {
        changing.current = false;
        setTransitioning(false);
      }
    }
  }, [status, expireSession]);

  const loadFeedback = useCallback(async () => {
    const current = generation.current;
    const currentSession = session.current;
    const sessionStartedAt = startedAt.current;
    setFeedbackStatus("pending");
    try {
      const id = await currentSession;
      if (!id) throw new Error("Session unavailable");
      const result = await changeAiSession(id, "end");
      if (result.evaluation && !saved.current.has(id)) {
        saved.current.add(id);
        const elapsed = Math.max(1, Math.ceil((Date.now() - sessionStartedAt) / 60000));
        saveSession({
          id: `S-${Date.now()}`, patient: patient.name, scenario: patient.scenario,
          date: new Date().toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }),
          duration: `${elapsed} min`, score: result.evaluation.overall, status: "Completed",
        });
        if (current === generation.current) toast.success("Session complete", { description: "Your feedback is ready below." });
      }
      if (current !== generation.current) return;
      setFeedback(result.evaluation);
      setFeedbackStatus(result.evaluationStatus);
    } catch (error) {
      if (current === generation.current) {
        setFeedbackStatus(error instanceof ConversationApiError && error.status === 404 ? "unavailable" : "failed");
      }
    }
  }, []);

  const end = useCallback(() => {
    if (changing.current) return;
    generation.current++;
    startingRef.current = false;
    setStarting(false);
    sending.current = false;
    setTyping(false);
    setMessages((prev) => [...prev, make("system", "Session ended")]);
    setStatus("ended");
    if (wasEscalated) {
      void session.current.then((id) => id ? changeAiSession(id, "end") : undefined)
        .catch(() => toast.error("Could not close the server session."));
      toast("Session ended", { description: "Take the time you need and speak with your trainer." });
      return;
    }
    void loadFeedback();
  }, [make, wasEscalated, loadFeedback]);

  const send = useCallback(async (text: string): Promise<boolean> => {
    const trimmed = text.trim();
    if (!trimmed || status !== "active" || sending.current || changing.current) return false;
    const current = generation.current;
    const studentMessage = make("student", trimmed);
    if (attempt.current?.text !== trimmed) {
      attempt.current = { text: trimmed, id: newTurnId() };
    }
    const requestId = attempt.current.id;
    sending.current = true;
    setMessages((prev) => [...prev, studentMessage]);
    setTyping(true);
    try {
      const id = await session.current;
      if (current !== generation.current) return false;
      if (!id) throw new Error("Session unavailable");
      const result = await sendAiMessage(id, trimmed, requestId);
      if (current !== generation.current) return false;
      attempt.current = null;
      if ("escalation" in result) {
        setWasEscalated(true);
        setStatus("escalated");
        setMessages((prev) => [
          ...prev.filter((message) => message.id !== studentMessage.id),
          { ...make("system", result.escalation.message), support: true },
        ]);
        return true;
      }
      setMessages((prev) => [...prev, make("margaret", result.reply)]);
      setMemory(displayMemory(result.session));
      return true;
    } catch (error) {
      if (current === generation.current) {
        if (error instanceof ConversationApiError && error.status === 404) {
          setMessages((prev) => prev.filter((message) => message.id !== studentMessage.id));
          expireSession();
          return false;
        }
        setMessages((prev) => prev.filter((message) => message.id !== studentMessage.id));
        if (error instanceof ConversationApiError && error.status === 503) {
          toast.error("The AI provider is not configured. Set GROQ_API_KEY in .env and restart the app.");
        } else if (error instanceof TypeError) {
          toast.error("Cannot connect to the backend. Keep npm run dev running and try again.");
        } else {
          toast.error("Margaret could not respond. Please try again.");
        }
      }
      return false;
    } finally {
      if (current === generation.current) {
        sending.current = false;
        setTyping(false);
      }
    }
  }, [status, make, expireSession]);

  return { status, messages, memory, typing, starting, transitioning, wasEscalated, feedback, feedbackStatus, retryFeedback: loadFeedback, start, togglePause, end, send };
}
