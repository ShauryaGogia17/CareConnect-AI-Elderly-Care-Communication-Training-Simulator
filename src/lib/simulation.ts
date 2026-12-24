import { pressuredReply, scriptedReplies, type ScriptedReply } from "./mock-data";

const pressurePattern = /\b(must|have to|hurry|right now|you need to|stop being)\b/i;

/**
 * Simulated response picker. Swap this for a real API call later —
 * the rest of the app only depends on the returned shape.
 */
export function pickReply(studentText: string, turn: number): ScriptedReply {
  if (pressurePattern.test(studentText)) return pressuredReply;
  const reply = scriptedReplies[turn % scriptedReplies.length];
  return reply ?? pressuredReply;
}

export function nowLabel(): string {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
