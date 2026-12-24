import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import { config } from "../config/env.js";
import { resolveBehaviour, type BehaviourAssessment } from "./behaviour.js";
import { margaretPrompt } from "../prompts/margaret.js";
import { updateConversationMemory, type MemoryItem } from "./memory.js";
import type { Message } from "./sessions.js";

export class ConversationUnavailable extends Error {}

const turnSchema = z.object({ reply: z.string() });
export interface ConversationTurn {
  safety?: "continue" | "pause";
  reply: string;
  memory: MemoryItem[];
  behaviour: BehaviourAssessment;
}
export type ReplyGenerator = (
  history: readonly Message[], text: string, memory: readonly MemoryItem[], previous?: BehaviourAssessment | null
) => Promise<ConversationTurn>;


export const generateMargaretReply: ReplyGenerator = async (history, text, memory) => {
  if (!config.groqApiKey) {
    throw new ConversationUnavailable("AI provider is not configured");
  }
  const client = new OpenAI({
    apiKey: config.groqApiKey,
    baseURL: "https://api.groq.com/openai/v1",
    timeout: 20000,
    maxRetries: 0,
  });
  const studentCount = history.filter((message) => message.role === "student").length;
  const recent = history.slice(-40);
  let studentTurn = studentCount - recent.filter((message) => message.role === "student").length;
  const input = [
    ...recent.map((message) => ({
      role: message.role === "margaret" ? "assistant" as const : "user" as const,
      content: message.role === "student" ? `[Student turn ${++studentTurn}] ${message.text}` : message.text,
    })),
    { role: "user" as const, content: `[Student turn ${studentCount + 1}] ${text}` },
  ];
  const response = await client.chat.completions.create({
    model: config.groqConversationModel,
    messages: [
      { role: "system", content: `${margaretPrompt}\n\nUse this compact session memory as established context, but prioritise the recent dialogue and never invent details:\n${JSON.stringify(memory)}` },
      ...input,
    ],
    response_format: zodResponseFormat(turnSchema, "margaret_turn"),
    max_completion_tokens: 180,
    reasoning_effort: "none",
  });
  const content = response.choices[0]?.message.content;
  if (!content) throw new Error("Provider returned no text");
  const turn = turnSchema.parse(JSON.parse(content));
  if (!turn.reply.trim()) throw new Error("Provider returned no reply");
  const reply = turn.reply.trim();
  const conciseReply = reply.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ").split(/\s+/).slice(0, 55).join(" ");
  return {
    safety: "continue", reply: conciseReply, memory: updateConversationMemory(memory, text, conciseReply),
    behaviour: resolveBehaviour({ category: "unclear", rationale: "Classified from the student's words and conversation context." }, history, text),
  };
};
