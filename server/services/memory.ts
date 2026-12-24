import { z } from "zod";

export const memoryItemSchema = z.object({
  kind: z.enum(["student_detail", "concern", "preference", "resident_detail"]),
  detail: z.string(),
});
export const memorySchema = z.array(memoryItemSchema);
export type MemoryItem = z.infer<typeof memoryItemSchema>;

export function compactMemory(items: MemoryItem[]): MemoryItem[] {
  const seen = new Set<string>();
  return items.flatMap((item) => {
    const detail = item.detail.trim().slice(0, 300);
    const key = `${item.kind}:${detail.toLowerCase()}`;
    if (!detail || seen.has(key)) return [];
    seen.add(key);
    return [{ kind: item.kind, detail }];
  }).slice(0, 16);
}

export function updateConversationMemory(existing: readonly MemoryItem[], studentText: string, reply: string): MemoryItem[] {
  const next = [...existing];
  const add = (kind: MemoryItem["kind"], detail: string) => next.push({ kind, detail });
  const name = studentText.match(/\b(?:my name is|please call me)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/i)?.[1];
  if (name) add("student_detail", `The student's name is ${name}.`);

  const dialogue = `${studentText} ${reply}`.toLowerCase();
  const margaret = reply.toLowerCase();
  if (/\b(?:cold|chilly|freezing)\b/.test(margaret)) add("concern", "Margaret is concerned about the bathroom feeling cold.");
  if (/\b(?:slippery|slipped|slipping|slip|fall|falling)\b/.test(margaret)) add("concern", "Margaret is concerned about slipping or falling.");
  if (/\b(?:privacy|private|exposed)\b/.test(margaret)) add("preference", "Margaret values privacy during personal care.");
  if (/\b(?:not ready|rather wait|wait until|not today)\b/.test(margaret)) add("preference", "Margaret prefers to wait before personal care.");
  if (/\b(?:warm towel|towel around)\b/.test(studentText.toLowerCase())) add("student_detail", "The student offered a warm towel for privacy and comfort.");
  if (/\b(?:tea|cup of tea)\b/.test(dialogue) && /\b(?:prefer|rather|like|would you)\b/.test(dialogue)) add("resident_detail", "Tea was discussed as an option before personal care.");
  return compactMemory(next);
}
