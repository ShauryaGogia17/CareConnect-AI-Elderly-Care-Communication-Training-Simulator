import { useEffect } from "react";
import { AppShell } from "@/components/app/AppShell";
import { WelcomeBanner } from "@/components/simulation/WelcomeBanner";
import { ProfileCard } from "@/components/simulation/ProfileCard";
import { ChatPanel } from "@/components/simulation/ChatPanel";
import { InfoPanel } from "@/components/simulation/InfoPanel";
import { FeedbackDashboard } from "@/components/simulation/FeedbackDashboard";
import { useCurrentSimulation } from "@/components/app/SimulationProvider";

export function SimulationPage() {
  const sim = useCurrentSimulation();
  const ended = sim.status === "ended";

  useEffect(() => {
    if (!ended) return;
    const t = setTimeout(
      () => document.getElementById("feedback")?.scrollIntoView({ behavior: "smooth" }),
      350,
    );
    return () => clearTimeout(t);
  }, [ended]);

  return (
    <AppShell title="Care Simulation" crumbs={["Home", "Simulation", "Margaret's Session"]}>
      <div className="space-y-6">
        <WelcomeBanner />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] 2xl:grid-cols-[18rem_minmax(0,1fr)_20rem]">
          <div className="grid min-w-0 content-start gap-6 2xl:contents">
            <ProfileCard />
            <ChatPanel
              status={sim.status}
              messages={sim.messages}
              typing={sim.typing}
              starting={sim.starting}
              transitioning={sim.transitioning}
              wellbeingPaused={sim.wasEscalated}
              onStart={sim.start}
              onTogglePause={sim.togglePause}
              onEnd={sim.end}
              onSend={sim.send}
            />
          </div>
          <InfoPanel memory={sim.memory} />
        </div>
        <FeedbackDashboard
          feedback={sim.feedback}
          status={sim.feedbackStatus}
          ended={ended}
          onRetry={sim.retryFeedback}
          pausedForWellbeing={sim.wasEscalated}
        />
      </div>
    </AppShell>
  );
}
