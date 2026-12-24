import type { MemoryItem } from "./mock-data";
import type { EvaluationStatus, SessionEvaluation } from "../../shared/evaluation";

interface ApiSession {
  id: string;
  evaluationStatus: EvaluationStatus;
  evaluation: SessionEvaluation | null;
  memory: { kind: "student_detail" | "concern" | "preference" | "resident_detail"; detail: string }[];
}
export class ConversationApiError extends Error {
  constructor(public readonly status: number) {
    super("The conversation service is unavailable. Please try again.");
  }
}
export function newTurnId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}
async function request<T>(path: string, method: string, body?: unknown, requestId?: string): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (requestId) headers["Idempotency-Key"] = requestId;
  const response = await fetch(`/api/sessions${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new ConversationApiError(response.status);
  return await response.json() as T;
}

export function createAiSession() {
  return request<ApiSession>("", "POST", { scenarioOpening: true });
}
export function sendAiMessage(id: string, text: string, requestId: string) {
  return request<{ reply: string; session: ApiSession } | { escalation: { message: string }; session: ApiSession }>(`/${encodeURIComponent(id)}/conversation`, "POST", { text }, requestId);
}
export function changeAiSession(id: string, action: "pause" | "resume" | "end") {
  return request<ApiSession>(`/${encodeURIComponent(id)}/${action}`, "POST");
}
export function displayMemory(session: ApiSession): MemoryItem[] {
  return session.memory.map(({ kind, detail }) => ({
    id: `${kind}:${detail}`,
    label: kind === "student_detail" ? "Student shared" : kind === "concern" ? "Margaret's concern" : kind === "resident_detail" ? "Margaret shared" : "Margaret's preference",
    detail,
  }));
}
