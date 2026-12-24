import type { BehaviourAssessment } from "./behaviour.js";
import { compactMemory, type MemoryItem } from "./memory.js";
import { randomUUID } from "node:crypto";
import type { EvaluationStatus, SessionEvaluation } from "../../shared/evaluation.js";
import { openingLine, openingMemory } from "../../shared/scenario.js";

export type SessionStatus = "active" | "paused" | "escalated" | "ended";
export interface Message {
  id: string;
  role: "student" | "margaret";
  text: string;
  createdAt: string;
  requestId?: string;
}
export interface Session {
  id: string;
  status: SessionStatus;
  createdAt: string;
  updatedAt: string;
  messages: Message[];
  memory: MemoryItem[];
  revision: number;
  behaviourHistory: { messageId: string; assessment: BehaviourAssessment }[];
  wasEscalated: boolean;
  evaluationStatus: EvaluationStatus;
  evaluation: SessionEvaluation | null;
  escalationRequestId?: string;
}

const sessions = new Map<string, Session>();

export function createSession(scenarioOpening = false): Session {
  const now = new Date().toISOString();
  const session: Session = {
    id: randomUUID(),
    status: "active",
    createdAt: now,
    updatedAt: now,
    messages: [],
    memory: [],
    revision: 0,
    behaviourHistory: [],
    wasEscalated: false,
    evaluationStatus: "not_started",
    evaluation: null,
  };
  if (scenarioOpening) {
    session.messages.push({ id: randomUUID(), role: "margaret", text: openingLine, createdAt: now });
    session.memory.push({ ...openingMemory });
  }
  sessions.set(session.id, session);
  return session;
}

export function getSession(id: string) {
  return sessions.get(id);
}

export function updateStatus(session: Session, status: SessionStatus) {
  session.status = status;
  if (status === "escalated") session.wasEscalated = true;
  session.revision++;
  session.updatedAt = new Date().toISOString();
  return session;
}

export function addMessage(session: Session, text: string) {
  const now = new Date().toISOString();
  session.messages.push({ id: randomUUID(), role: "student", text, createdAt: now });
  session.revision++;
  session.updatedAt = now;
  return session;
}

export function deleteSession(id: string) {
  return sessions.delete(id);
}

export function addExchange(session: Session, text: string, reply: string, memory: MemoryItem[], behaviour: BehaviourAssessment, requestId?: string) {
  const now = new Date().toISOString();
  const studentMessageId = randomUUID();
  session.messages.push(
    { id: studentMessageId, role: "student", text, createdAt: now, ...(requestId ? { requestId } : {}) },
    { id: randomUUID(), role: "margaret", text: reply, createdAt: now },
  );
  session.memory = compactMemory(memory);
  session.behaviourHistory.push({ messageId: studentMessageId, assessment: behaviour });
  session.revision++;
  session.updatedAt = now;
  return session;
}

export function clearHistory(session: Session) {
  session.messages = [];
  session.memory = [];
  session.behaviourHistory = [];
  delete session.escalationRequestId;
  session.evaluation = null;
  session.evaluationStatus = "not_started";
  session.revision++;
  session.updatedAt = new Date().toISOString();
  return session;
}
