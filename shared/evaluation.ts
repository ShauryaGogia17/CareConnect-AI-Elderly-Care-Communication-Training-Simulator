export const evaluationCategories = [
  { key: "communication", title: "Communication skills" },
  { key: "empathy", title: "Empathy and patience" },
  { key: "consent", title: "Respect for consent" },
  { key: "dignity", title: "Preservation of dignity" },
  { key: "listening", title: "Active listening" },
  { key: "concerns", title: "Understanding Margaret's concerns" },
  { key: "professional", title: "Professional behaviour" },
] as const;

export type EvaluationCategory = typeof evaluationCategories[number]["key"];

export interface CategoryResult {
  score: number | null;
  explanation: string;
  evidence: { turn: number; text: string }[];
  suggestion: string;
}

export interface EvaluationSummary {
  text: string;
  evidence: { turn: number; text: string }[];
}

export interface SessionEvaluation {
  categories: Record<EvaluationCategory, CategoryResult>;
  summaries: {
    communication: EvaluationSummary;
    consent: EvaluationSummary;
    dignity: EvaluationSummary;
  };
  overall: number | null;
  strengths: string[];
  improvements: string[];
  recommendations: string[];
  assessment: string;
  behaviour?: {
    category: "respectful" | "forceful" | "empathetic" | "unclear";
    rationale: string;
  };
}

export type EvaluationStatus = "not_started" | "pending" | "ready" | "failed" | "unavailable";
