import { Brain, Cake, ShowerHead, Smile } from "lucide-react";
import { images, patient } from "@/lib/mock-data";

const rows = [
  { icon: Cake, label: "Age", value: patient.age },
  { icon: Brain, label: "Condition", value: patient.condition },
  { icon: Smile, label: "Personality", value: patient.personality },
  { icon: ShowerHead, label: "Scenario", value: patient.scenario },
];

export function ProfileCard() {
  return (
    <section
      aria-label="Margaret's profile"
      className="card-surface overflow-hidden transition-shadow duration-300 hover:shadow-elegant"
    >
      <div className="bg-gradient-banner h-24 md:max-2xl:hidden" />
      <div className="-mt-16 px-6 pb-6 text-center md:max-2xl:mt-0 md:max-2xl:flex md:max-2xl:items-center md:max-2xl:gap-6 md:max-2xl:p-6">
        <div className="md:max-2xl:w-52 md:max-2xl:shrink-0">
          <img
            src={images.margaret}
            alt="Margaret Wilson, an elderly woman with white hair wearing a lilac cardigan"
            width={640}
            height={640}
            className="mx-auto size-32 rounded-full object-cover shadow-elegant ring-4 ring-card"
          />
          <h3 className="mt-4 font-display text-2xl font-semibold">{patient.name}</h3>
          <p className="text-sm text-muted-foreground">Resident · Simulated persona</p>
        </div>

        <div className="min-w-0 md:max-2xl:flex-1">
          <dl className="mt-5 grid gap-3 text-left md:max-2xl:mt-0 md:max-2xl:grid-cols-2">
            {rows.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex gap-3 rounded-2xl bg-muted p-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <dt className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    {label}
                  </dt>
                  <dd className="text-sm font-medium">{value}</dd>
                </div>
              </div>
            ))}
          </dl>

          <ul className="mt-5 flex flex-wrap justify-center gap-2 md:max-2xl:mt-4 md:max-2xl:justify-start">
            {patient.tags.map((tag) => (
              <li
                key={tag}
                className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground"
              >
                {tag}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
