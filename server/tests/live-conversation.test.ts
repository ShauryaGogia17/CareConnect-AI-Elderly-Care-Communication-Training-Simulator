import { test } from "node:test";
import assert from "node:assert/strict";
import { generateMargaretReply } from "../services/conversation.js";
import type { Message } from "../services/sessions.js";

const cases = [
  ["Good morning, Margaret. May I sit with you?", "What makes you unsure about the shower?"],
  ["You must shower right now.", "I'm sorry I rushed you. We can wait."],
  ["Would you like to wash at the sink or leave it until later?", "I understand you don't want to today."],
];

for (const [index, dialogue] of cases.entries()) {
  test(`live Margaret conversation ${index + 1}`, {
    skip: process.env.LIVE_CONVERSATION_TEST !== "1" ? "Live test is opt in" : !process.env.GROQ_API_KEY ? "GROQ_API_KEY is not configured" : false,
  }, async () => {
    const history: Message[] = [];
    let memory: Awaited<ReturnType<typeof generateMargaretReply>>["memory"] = [];
    for (const text of dialogue) {
      const turn = await generateMargaretReply(history, text, memory);
      const reply = turn.reply;
      memory = turn.memory;
      assert(reply.trim().length > 0);
      console.log(`Student: ${text}\nMargaret: ${reply}`);
      history.push(
        { id: String(history.length), role: "student", text, createdAt: new Date().toISOString() },
        { id: String(history.length + 1), role: "margaret", text: reply, createdAt: new Date().toISOString() },
      );
    }
  });
}

test("live Margaret recalls an earlier offer", {
  skip: process.env.LIVE_CONVERSATION_TEST !== "1" ? "Live test is opt in" : !process.env.GROQ_API_KEY ? "GROQ_API_KEY is not configured" : false,
}, async () => {
  const first = await generateMargaretReply([], "I can bring you a warm towel, Margaret.", []);
  const history: Message[] = [
    { id: "1", role: "student", text: "I can bring you a warm towel, Margaret.", createdAt: new Date().toISOString() },
    { id: "2", role: "margaret", text: first.reply, createdAt: new Date().toISOString() },
  ];
  const recall = await generateMargaretReply(history, "What did I offer to bring?", first.memory);
  console.log("Recall:", recall.reply);
  assert.match(recall.reply, /towel/i);
});
