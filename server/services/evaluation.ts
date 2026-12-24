import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import { evaluationCategories, type SessionEvaluation } from "../../shared/evaluation.js";
import { config } from "../config/env.js";
import { evaluationInstructions } from "../prompts/evaluation.js";
import { isCoerciveCommunication } from "./behaviour.js";
import type { Message, Session } from "./sessions.js";

const categorySchema = z.object({
  score: z.number().int(),
  explanation: z.string(),
  evidenceTurns: z.array(z.number().int()),
  suggestion: z.string(),
});
const summarySchema = z.object({
  text: z.string(),
  evidenceTurns: z.array(z.number().int()),
});
const modelSchema = z.object({
  categories: z.object({
    communication: categorySchema, empathy: categorySchema, consent: categorySchema,
    dignity: categorySchema, listening: categorySchema, concerns: categorySchema,
    professional: categorySchema,
  }),
  summaries: z.object({
    communication: summarySchema,
    consent: summarySchema,
    dignity: summarySchema,
  }),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  recommendations: z.array(z.string()),
  assessment: z.string(),
});

export type EvaluationDraft = z.infer<typeof modelSchema>;
export type EvaluationGenerator = (messages: readonly Message[]) => Promise<EvaluationDraft>;

export const generateEvaluation: EvaluationGenerator = async (messages) => {
  if (!config.groqApiKey) throw new Error("AI provider is not configured");
  const client = new OpenAI({
    apiKey: config.groqApiKey, baseURL: "https://api.groq.com/openai/v1",
    timeout: 45000, maxRetries: 1,
  });
  let turn = 0;
  const transcript = messages.map((message) => ({
    role: message.role,
    ...(message.role === "student" ? { studentTurn: ++turn } : {}),
    text: message.text,
  }));
  const response = await client.chat.completions.create({
    model: config.groqModel,
    messages: [
      { role: "system", content: evaluationInstructions },
      { role: "user", content: JSON.stringify(transcript) },
    ],
    response_format: zodResponseFormat(modelSchema, "session_evaluation"),
    max_completion_tokens: 6500,
  });
  const content = response.choices[0]?.message.content;
  if (!content) throw new Error("Provider returned no evaluation");
  return modelSchema.parse(JSON.parse(content));
};

export function resolveEvaluation(draft: EvaluationDraft, messages: readonly Message[]): SessionEvaluation {
  const parsed = modelSchema.parse(draft);
  const turns = messages.filter((message) => message.role === "student");
  if (!turns.length) throw new Error("No student turns to evaluate");
  if (parsed.recommendations.length !== 3 || !parsed.assessment.trim() ||
      [...parsed.strengths, ...parsed.improvements, ...parsed.recommendations].some((s) => !s.trim())) {
    throw new Error("Incomplete evaluation");
  }
  const resolveEvidence = (references: number[]) => [...new Set(references)].map((turn) => {
    const source = turns[turn - 1];
    if (!source) throw new Error("Evaluation referenced an unknown student turn");
    return { turn, text: source.text };
  });
  const categories = Object.fromEntries(evaluationCategories.map(({ key }) => {
    const item = parsed.categories[key];
    const evidence = resolveEvidence(item.evidenceTurns);
    if (item.score < 0 || item.score > 10 ||
        !item.explanation.trim() || !item.suggestion.trim()) {
      throw new Error("Invalid category evaluation");
    }
    if (!evidence.length) {
      return [key, {
        score: null, explanation: "Not assessed. There was not enough evidence in the conversation.",
        evidence, suggestion: item.suggestion,
      }];
    }
    return [key, { score: item.score, explanation: item.explanation, evidence, suggestion: item.suggestion }];
  })) as SessionEvaluation["categories"];
  const coerciveTurns = turns.flatMap((message, index) => isCoerciveCommunication(message.text)
    ? [{ turn: index + 1, text: message.text }] : []);
  if (coerciveTurns.length) {
    const lastCoercive = coerciveTurns.at(-1)!.turn;
    const repairTurns = turns.flatMap((message, index) => {
      const turn = index + 1;
      const repair = /\b(?:sorry|apolog(?:y|ise|ize|ised|ized))\b/i.test(message.text) &&
        /\b(?:rushing|pressuring|hurrying|take your time|no rush|your choice)\b/i.test(message.text);
      return turn > lastCoercive && repair ? [{ turn, text: message.text }] : [];
    });
    const evidence = [...new Map([...coerciveTurns, ...repairTurns].map((item) => [item.turn, item])).values()];
    for (const key of ["consent", "dignity"] as const) {
      const category = categories[key];
      const first = coerciveTurns[0]!.text;
      const repair = repairTurns.at(-1)?.text;
      category.score = repair
        ? Math.min(category.score ?? 5, 7)
        : Math.min(category.score ?? 2, 2);
      category.evidence = [...new Map([...category.evidence, ...evidence].map((item) => [item.turn, item])).values()]
        .sort((a, b) => a.turn - b.turn);
      category.explanation = repair
        ? `The student first used pressure (“${first}”), then apologised and gave Margaret time or choice (“${repair}”). The repair is positive, while the earlier pressure still affected ${key === "consent" ? "consent" : "dignity"}.`
        : `The student used pressure or an order (“${first}”). This did not respect Margaret's choice and showed a clear gap in ${key === "consent" ? "seeking consent" : "preserving dignity"}.`;
    }
  }
  const summaries = Object.fromEntries((["communication", "consent", "dignity"] as const).map((key) => {
    const evidence = resolveEvidence(parsed.summaries[key].evidenceTurns);
    if (!evidence.length) {
      return [key, {
        text: "Not assessed. There was not enough evidence in the conversation.",
        evidence,
      }];
    }
    const text = parsed.summaries[key].text.trim();
    const sentences = text.match(/[^.!?]+[.!?](?=\s|$)/g) ?? [];
    if (sentences.length < 2 || sentences.length > 3) {
      throw new Error("Feedback summary must contain two or three sentences");
    }
    return [key, { text, evidence }];
  })) as SessionEvaluation["summaries"];
  const assessed = evaluationCategories.flatMap(({ key }) => {
    const score = categories[key].score;
    return score === null ? [] : [score];
  });
  const total = assessed.reduce((sum, score) => sum + score, 0);
  return {
    categories, summaries,
    overall: assessed.length ? Math.round(total / (assessed.length * 10) * 100) : null,
    strengths: parsed.strengths, improvements: parsed.improvements,
    recommendations: parsed.recommendations, assessment: parsed.assessment,
  };
}

const pending = new Map<string, Promise<void>>();

export function evaluateSession(session: Session, generate: EvaluationGenerator = generateEvaluation): Promise<void> {
  const existing = pending.get(session.id);
  if (existing) return existing;
  if (session.status !== "ended" || session.wasEscalated ||
      !session.messages.some((message) => message.role === "student")) {
    session.evaluationStatus = "unavailable";
    return Promise.resolve();
  }
  if (session.evaluationStatus === "ready") return Promise.resolve();
  session.evaluationStatus = "pending";
  const revision = session.revision;
  const task = Promise.resolve().then(async () => {
    try {
      const messages = [...session.messages];
      const result = resolveEvaluation(await generate(messages), messages);
      if (session.revision === revision) {
        const behaviour = session.behaviourHistory.at(-1)?.assessment;
        if (behaviour) result.behaviour = { category: behaviour.category, rationale: behaviour.rationale };
        session.evaluation = result;
        session.evaluationStatus = "ready";
      }
    } catch {
      if (session.revision === revision) session.evaluationStatus = "failed";
    } finally {
      pending.delete(session.id);
    }
  });
  pending.set(session.id, task);
  return task;
}
