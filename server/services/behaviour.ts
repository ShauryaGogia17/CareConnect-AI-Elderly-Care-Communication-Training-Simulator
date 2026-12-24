import { z } from "zod";
import type { Message } from "./sessions.js";

export const dimensions = [
  "patience", "empathy", "active_listening", "respectful_language",
  "consent_seeking", "understanding_concerns", "professional_communication",
] as const;
export const behaviourCategorySchema = z.enum(["respectful", "forceful", "empathetic", "unclear"]);
const observationSchema = z.object({
  signal: z.enum(["demonstrated", "concern", "unclear"]),
  evidence: z.string(),
  explanation: z.string(),
});
export const behaviourSchema = z.object({
  category: behaviourCategorySchema,
  rationale: z.string(),
  dimensions: z.object({
    patience: observationSchema,
    empathy: observationSchema,
    active_listening: observationSchema,
    respectful_language: observationSchema,
    consent_seeking: observationSchema,
    understanding_concerns: observationSchema,
    professional_communication: observationSchema,
  }),
});
export type BehaviourAssessment = z.infer<typeof behaviourSchema>;

export function emptyBehaviour(): BehaviourAssessment {
  const unknown = () => ({ signal: "unclear" as const, evidence: "", explanation: "Insufficient evidence." });
  return {
    category: "unclear", rationale: "Insufficient evidence.",
    dimensions: {
      patience: unknown(), empathy: unknown(), active_listening: unknown(),
      respectful_language: unknown(), consent_seeking: unknown(),
      understanding_concerns: unknown(), professional_communication: unknown(),
    },
  };
}

export function isCoerciveCommunication(text: string): boolean {
  const value = text.trim().toLowerCase();
  return /^(?:margaret[, ]*)?(?:come on[, ]+)?(?:get up|hurry(?: up)?|stop arguing)\b/.test(value) ||
    /\b(?:i don't have all day|you have to (?:do it|shower|take a shower)|you must (?:shower|come with me)|taking you to (?:the )?bathroom now|you're smelling|you are smelling)\b/.test(value);
}

export const modelBehaviourSchema = z.object({
  category: behaviourCategorySchema,
  rationale: z.string(),
});

export function resolveBehaviour(
  assessment: z.infer<typeof modelBehaviourSchema>, history: readonly Message[], text: string,
): BehaviourAssessment {
  const turns = [...history.filter((message) => message.role === "student").map((message) => message.text), text];
  const result = emptyBehaviour();
  result.category = assessment.category;
  result.rationale = assessment.rationale;
  const set = (dimension: typeof dimensions[number], pattern: RegExp, signal: "demonstrated" | "concern", explanation: string) => {
    const index = turns.reduce((found, turn, current) => pattern.test(turn) ? current : found, -1);
    if (index >= 0) result.dimensions[dimension] = { signal, evidence: turns[index]!.slice(0, 300), explanation };
  };
  set("patience", /\b(?:take your time|no rush|we can wait|when you're ready|when you are ready)\b/i, "demonstrated", "The student gave Margaret time to decide.");
  set("patience", /\b(?:hurry(?: up)?|we don't have time|i don't have all day|right now)\b/i, "concern", "The student rushed Margaret.");
  set("empathy", /\b(?:i hear|i understand|that sounds|i'm sorry|i am sorry|must feel|must be difficult)\b/i, "demonstrated", "The student acknowledged Margaret's feelings or concern.");
  set("active_listening", /\b(?:you said|you mentioned|i hear that|i understand that|because it feels|you don't feel comfortable)\b/i, "demonstrated", "The student reflected Margaret's stated concern.");
  set("respectful_language", /\b(?:get up|hurry(?: up)?|stop arguing|you have to|you must|you're smelling|taking you to)\b/i, "concern", "The student used pressuring or insulting language.");
  set("respectful_language", /\b(?:please|would you|may i|your choice|i respect|when you're ready)\b/i, "demonstrated", "The student used respectful, choice-preserving language.");
  set("consent_seeking", /\b(?:get up|hurry(?: up)?|stop arguing|you have to|you must|taking you to)\b/i, "concern", "The student did not seek Margaret's consent before personal care.");
  set("consent_seeking", /\b(?:may i|would you like|would that be alright|is that okay|your choice|would you prefer)\b/i, "demonstrated", "The student asked permission or offered a choice.");
  set("understanding_concerns", /\b(?:cold|privacy|private|slippery|fall|uncomfortable|worried|scared|rushed)\b/i, "demonstrated", "The student addressed a concern Margaret expressed.");
  set("professional_communication", /\b(?:get up|hurry(?: up)?|stop arguing|you have to|you must|you're smelling|taking you to)\b/i, "concern", "The student pressured or insulted Margaret.");
  set("professional_communication", /\b(?:please|may i|would you|i'm sorry|i am sorry|i respect)\b/i, "demonstrated", "The student used calm and professional language.");
  const priorCoercion = history.some((message) => message.role === "student" && isCoerciveCommunication(message.text));
  if (isCoerciveCommunication(text)) {
    result.category = "forceful";
    result.rationale = "The student used an order, pressure or insulting language about personal care.";
    for (const dimension of ["consent_seeking", "respectful_language", "professional_communication"] as const) {
      result.dimensions[dimension] = {
        signal: "concern", evidence: text.slice(0, 300),
        explanation: "This wording pressures Margaret and does not respect her choice.",
      };
    }
  } else if (priorCoercion && /\b(?:sorry|apolog(?:y|ise|ize|ised|ized))\b/i.test(text) &&
    /\b(?:rushing|pressuring|hurrying|take your time|no rush|your choice)\b/i.test(text)) {
    result.category = "respectful";
    result.rationale = "The student acknowledged the earlier pressure and gave Margaret time or choice.";
    result.dimensions.respectful_language = {
      signal: "demonstrated", evidence: text.slice(0, 300),
      explanation: "The student apologised and changed to a more respectful pace.",
    };
    result.dimensions.consent_seeking = {
      signal: "demonstrated", evidence: text.slice(0, 300),
      explanation: "The student restored Margaret's time and choice after rushing her.",
    };
  } else if (/\b(?:i hear|i understand|that sounds|i'm sorry|i am sorry|it's okay to feel|i'm here|i am here|must feel)\b/i.test(text)) {
    result.category = "empathetic";
    result.rationale = "The student acknowledged Margaret's feelings or offered reassurance.";
  } else if (/\b(?:may i|would you like|would that be alright|is that okay|your choice|would you prefer|when you're ready|we can wait)\b/i.test(text)) {
    result.category = "respectful";
    result.rationale = "The student offered time, permission or a choice.";
  }
  return result;
}
