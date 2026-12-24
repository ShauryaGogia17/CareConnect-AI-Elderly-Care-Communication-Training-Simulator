import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  ClipboardList,
  Download,
  Handshake,
  Lightbulb,
  MessageCircleHeart,
  ShieldCheck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { patient } from "@/lib/mock-data";
import { evaluationCategories, type EvaluationStatus, type SessionEvaluation } from "../../../shared/evaluation";
import { downloadBlob } from "@/lib/simulation";
import { useProfileName } from "@/hooks/use-profile";

const icons: Record<string, LucideIcon> = {
  communication: MessageCircleHeart,
  consent: Handshake,
  dignity: ShieldCheck,
};

function buildReport(profileName: string, feedback: SessionEvaluation) {
  const line = (items: string[]) => items.map((i) => `  - ${i}`).join("\n");
  return [
    "CareConnect AI — Session Feedback Report",
    "",
    `Student: ${profileName}`,
    `Resident: ${patient.name} (${patient.age})`,
    `Scenario: ${patient.scenario}`,
    `Date: ${new Date().toLocaleDateString()}`,
    "",
    "SUMMARY",
    ...(["communication", "consent", "dignity"] as const).flatMap((key) => {
      const summary = feedback.summaries?.[key];
      const title = key[0]!.toUpperCase() + key.slice(1);
      return [`${title}: ${summary?.text ?? "Not assessed. There was not enough evidence in the conversation."}`,
        ...(summary?.evidence ?? []).map((e) => `  Student turn ${e.turn}: ${e.text}`)];
    }),
    "",
    "SCORES",
    `Overall: ${typeof feedback.overall === "number" ? `${feedback.overall}/100` : "Not assessed"}`,
    ...evaluationCategories.flatMap(({ key, title }) => {
      const item = feedback.categories[key];
      return [
        `  ${title}: ${typeof item.score === "number" ? `${item.score}/10` : "Not assessed"} — ${item.explanation}`,
        ...item.evidence.map((e) => `    Student turn ${e.turn}: ${e.text}`),
        ...(!item.evidence.length ? ["    No supporting student turn identified."] : []),
        `    Suggestion: ${item.suggestion}`,
      ];
    }),
    "",
    "STRENGTHS",
    line(feedback.strengths),
    "",
    "AREAS FOR IMPROVEMENT",
    line(feedback.improvements),
    "",
    "RECOMMENDATIONS",
    line(feedback.recommendations),
    "",
    "FINAL ASSESSMENT",
    feedback.assessment,
    ...(feedback.behaviour ? [
      `Latest communication approach: ${feedback.behaviour.category} — ${feedback.behaviour.rationale}`,
    ] : []),
    "",
  ].join("\n");
}

function ListCard({
  title,
  icon: Icon,
  items,
  tone,
}: {
  title: string;
  icon: LucideIcon;
  items: string[];
  tone: string;
}) {
  return (
    <div className="card-surface p-5">
      <h4 className="flex items-center gap-2 text-sm font-semibold">
        <span className={`flex size-8 items-center justify-center rounded-xl ${tone}`}>
          <Icon className="size-4" aria-hidden />
        </span>
        {title}
      </h4>
      <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
        {!items.length && <li>No clear examples identified in this conversation.</li>}
        {items.map((i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary-glow" />
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FeedbackDashboard({ feedback, status, ended, onRetry, pausedForWellbeing = false }: {
  feedback: SessionEvaluation | null;
  status: EvaluationStatus;
  ended: boolean;
  onRetry: () => void;
  pausedForWellbeing?: boolean;
}) {
  const ready = ended && status === "ready" && !!feedback;
  const profileName = useProfileName();
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    if (!ready) {
      setFilled(false);
      return;
    }
    const t = setTimeout(() => setFilled(true), 150);
    return () => clearTimeout(t);
  }, [ready]);

  const download = () => {
    if (!feedback) return;
    downloadBlob(
      new Blob([buildReport(profileName, feedback)], { type: "text/plain;charset=utf-8" }),
      "careconnect-feedback-report.txt",
    );
    toast.success("Report downloaded");
  };

  return (
    <section id="feedback" aria-labelledby="feedback-title" className="scroll-mt-24">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="feedback-title" className="font-display text-2xl font-semibold">
            Feedback Dashboard
          </h2>
          <p className="text-sm text-muted-foreground">
            Conversation feedback on communication and care practice.
          </p>
        </div>
        <Button onClick={download} disabled={!ready} variant="outline" className="rounded-full">
          <Download aria-hidden /> Download Report
        </Button>
      </div>

      {!ready || !feedback ? (
        <div className="bg-gradient-banner rounded-3xl border border-dashed border-border p-10 text-center">
          <span className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-card text-primary shadow-soft">
            <ClipboardList className="size-7" aria-hidden />
          </span>
          <h3 className="mt-4 font-display text-xl font-semibold">
            {pausedForWellbeing ? "Session paused for wellbeing" : status === "pending"
              ? "Evaluating your conversation" : status === "failed" ? "Feedback could not be generated"
                : ended && status === "unavailable" ? "Feedback unavailable" : "Your feedback will appear here"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {pausedForWellbeing
              ? "No feedback score is shown for this session. Please speak with your trainer or supervisor."
              : status === "pending" ? "Your conversation is being reviewed."
                : status === "failed" ? "Please try generating your feedback again."
                  : ended && status === "unavailable" ? "Feedback is unavailable for this session. Start a new simulation to practise again."
                    : "Complete a simulation with Margaret and end the session to receive feedback."}
          </p>
          {status === "failed" && !pausedForWellbeing && (
            <Button variant="outline" className="mt-4 rounded-full" onClick={onRetry}>Retry feedback</Button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            {(["communication", "consent", "dignity"] as const).map((key) => {
              const title = key[0]!.toUpperCase() + key.slice(1);
              const summary = feedback.summaries?.[key];
              return (
                <article key={key} className="card-surface p-5">
                  <h3 className="font-display text-lg font-semibold">{title} summary</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {summary?.text ?? "Not assessed. There was not enough evidence in the conversation."}
                  </p>
                  {!!summary?.evidence.length && <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                    {summary.evidence.map((e) => <p key={e.turn}>Turn {e.turn}: “{e.text}”</p>)}
                  </div>}
                </article>
              );
            })}
          </div>
          {typeof feedback.overall === "number" && <div className="card-surface p-6">
            <h3 className="font-display text-xl font-semibold">Overall score</h3>
            <p className="font-display text-4xl font-semibold text-primary">{feedback.overall}<span className="text-base text-muted-foreground">/100</span></p>
            <p className="mt-3 text-sm text-muted-foreground">{feedback.assessment}</p>
            {feedback.behaviour && (
              <p className="mt-3 text-sm text-muted-foreground">
                <span className="font-semibold">Latest communication approach</span>
                {" "}{feedback.behaviour.category} · {feedback.behaviour.rationale}
              </p>
            )}
          </div>}
          <div className="grid gap-6 md:grid-cols-3">
            {evaluationCategories.map(({ key, title }, i) => {
              const s = feedback.categories[key];
              const Icon = icons[key] ?? ShieldCheck;
              return (
                <article
                  key={key}
                  className="card-surface animate-fade-up p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-elegant"
                  style={{ animationDelay: `${i * 0.1}s` }}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-2xl bg-secondary text-primary">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <p className="font-display text-4xl font-semibold text-primary">
                      {typeof s.score !== "number" ? <span className="text-base font-medium text-muted-foreground">Not assessed</span> : <>{s.score}<span className="text-base font-medium text-muted-foreground">/10</span></>}
                    </p>
                  </div>
                  <h3 className="mt-4 text-base font-semibold">{title}</h3>
                  {typeof s.score === "number" && <Progress
                    value={filled ? s.score * 10 : 0}
                    aria-label={`${title} score`}
                    className="mt-3 h-2.5 [&>div]:bg-gradient-primary [&>div]:duration-1000"
                  />}
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {s.explanation}
                  </p>
                  <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                    <p className="font-semibold">Conversation evidence</p>
                    {!s.evidence.length && <p>No supporting student turn identified.</p>}
                    {s.evidence.map((e) => <p key={e.turn}>Turn {e.turn}: “{e.text}”</p>)}
                    <p><span className="font-semibold">Suggestion</span> {s.suggestion}</p>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <ListCard
              title="Strengths"
              icon={CheckCircle2}
              items={feedback.strengths}
              tone="bg-success-soft text-success"
            />
            <ListCard
              title="Areas for Improvement"
              icon={TrendingUp}
              items={feedback.improvements}
              tone="bg-warning-soft text-warning"
            />
            <ListCard
              title="Recommendations"
              icon={Lightbulb}
              items={feedback.recommendations}
              tone="bg-secondary text-primary"
            />
          </div>
        </div>
      )}
    </section>
  );
}
