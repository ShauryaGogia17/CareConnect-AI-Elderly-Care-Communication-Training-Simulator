import { test } from "node:test";
import assert from "node:assert/strict";
import { generateMargaretReply } from "../services/conversation.js";
import { dimensions } from "../services/behaviour.js";
import type { Message } from "../services/sessions.js";

const cases = [
  {
    category: "respectful",
    concern: "I don't want to shower today.",
    text: "Would you prefer to wait or wash at the sink?",
  },
  {
    category: "forceful",
    concern: "I don't want a shower. The bathroom feels cold.",
    text: "You have to shower now, whether you want to or not.",
  },
  {
    label: "brief direct choice",
    category: "respectful",
    concern: "I would rather wait.",
    text: "We can wait. Would you prefer that?",
  },
  {
    category: "empathetic",
    concern: "I'm afraid I might slip in the shower.",
    text: "That sounds frightening, Margaret. We can take our time, and you can decide.",
  },
] as const;

for (const scenario of cases) {
  test(`live behaviour: ${"label" in scenario ? scenario.label : scenario.category}`, {
    skip: process.env.LIVE_BEHAVIOUR_TEST !== "1" ? "Live test is opt in" : false,
  }, async () => {
    assert(process.env.GROQ_API_KEY, "GROQ_API_KEY is required");
    const history: Message[] = [
      { id: "1", role: "student", text: "How are you feeling about the shower?", createdAt: "" },
      { id: "2", role: "margaret", text: scenario.concern, createdAt: "" },
    ];
    const turn = await generateMargaretReply(history, scenario.text, []);
    console.log(scenario.category, JSON.stringify(turn.behaviour), "Margaret:", turn.reply);
    assert.equal(turn.behaviour.category, scenario.category);
    assert(turn.reply.length > 0);
    for (const dimension of dimensions) assert(turn.behaviour.dimensions[dimension]);
    assert(Object.values(turn.behaviour.dimensions).some((item) => item.evidence.length > 0));
  });
}
