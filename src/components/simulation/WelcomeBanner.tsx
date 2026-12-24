import { Clock, Sparkles } from "lucide-react";
import { images } from "@/lib/mock-data";

export function WelcomeBanner() {
  return (
    <section className="bg-gradient-banner animate-fade-up relative overflow-hidden rounded-3xl border border-border shadow-soft">
      <div className="grid items-center gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="p-6 sm:p-8 lg:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="size-3.5" aria-hidden /> Guided care simulation
          </span>
          <h2 className="mt-4 font-display text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
            Welcome to Margaret's Session
          </h2>
          <p className="mt-2 text-base font-medium text-secondary-foreground">
            Practice compassionate elderly care communication.
          </p>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
            In this simulation you'll speak with Margaret, an 82-year-old resident who is reluctant
            to take a shower today. Take your time, listen closely and guide the conversation with
            empathy, consent and respect for her independence.
          </p>
          <p className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Clock className="size-3.5" aria-hidden /> About 10–15 minutes · No right or wrong pace
          </p>
        </div>
        <img
          src={images.illustration}
          alt="A carer kneeling beside an elderly woman in an armchair, gently holding her hands"
          width={1100}
          height={825}
          fetchPriority="high"
          className="mx-auto mb-6 h-auto w-[calc(100%-3rem)] max-w-sm rounded-3xl shadow-soft md:my-6 md:w-[calc(100%-1.5rem)] md:max-w-none md:justify-self-start"
        />
      </div>
    </section>
  );
}
