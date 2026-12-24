import {
  BookHeart,
  Brain,
  HandHeart,
  Handshake,
  HeartHandshake,
  LifeBuoy,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTrainerSupport } from "@/components/app/AppShell";
import type { MemoryItem } from "@/lib/mock-data";

const guidelines = [
  {
    icon: HandHeart,
    title: "Show Empathy",
    text: "Acknowledge Margaret's feelings before offering solutions.",
  },
  {
    icon: Handshake,
    title: "Respect Consent",
    text: "Ask permission and offer real choices at every step.",
  },
  {
    icon: ShieldCheck,
    title: "Preserve Dignity",
    text: "Protect her privacy and independence throughout.",
  },
];

function CardTitle({ icon: Icon, children }: { icon: typeof Brain; children: string }) {
  return (
    <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
      <span className="flex size-8 items-center justify-center rounded-xl bg-secondary text-primary">
        <Icon className="size-4" aria-hidden />
      </span>
      {children}
    </h3>
  );
}

export function InfoPanel({ memory }: { memory: MemoryItem[] }) {
  const openSupport = useTrainerSupport();

  return (
    <aside className="grid content-start gap-6 md:grid-cols-3 xl:grid-cols-1">
      <section className="card-surface p-5">
        <CardTitle icon={BookHeart}>Care Guidelines</CardTitle>
        <ul className="mt-4 space-y-3">
          {guidelines.map(({ icon: Icon, title, text }) => (
            <li
              key={title}
              className="flex gap-3 rounded-2xl border border-transparent bg-muted p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:bg-card hover:shadow-soft"
            >
              <span className="bg-gradient-primary flex size-9 shrink-0 items-center justify-center rounded-xl text-primary-foreground">
                <Icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs leading-relaxed text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card-surface p-5">
        <CardTitle icon={Brain}>Conversation Memory</CardTitle>
        {memory.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-muted/60 p-5 text-center">
            <Sparkles className="mx-auto size-6 text-primary-glow" aria-hidden />
            <p className="mt-2 text-sm font-semibold">Nothing remembered yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Key details Margaret shares will appear here as you talk.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-2" aria-live="polite">
            {memory.map((m) => (
              <li
                key={m.id}
                className="animate-fade-up rounded-2xl border border-border bg-secondary/60 px-3.5 py-2.5"
              >
                <p className="text-sm font-semibold text-secondary-foreground">{m.label}</p>
                <p className="text-xs text-muted-foreground">{m.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-3xl border border-border bg-cream p-5 shadow-soft">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
          <span className="flex size-8 items-center justify-center rounded-xl bg-card text-primary">
            <HeartHandshake className="size-4" aria-hidden />
          </span>
          Trainer Support
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-cream-foreground">
          Feeling unsure is part of learning. Your trainer is here to help you reflect, not to
          judge.
        </p>
        <Button onClick={openSupport} className="mt-4 w-full rounded-full">
          <LifeBuoy aria-hidden /> Contact Trainer
        </Button>
      </section>
    </aside>
  );
}
