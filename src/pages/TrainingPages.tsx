import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BarChart3, ClipboardList, MessagesSquare, Search } from "lucide-react";
import { AppShell } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sessionHistory, student } from "@/lib/mock-data";
import { readSessions } from "@/lib/session-store";
import { toast } from "sonner";
import { readProfileName, useProfileName } from "@/hooks/use-profile";

export function DashboardPage() {
  const profileName = useProfileName();
  const [completed] = useState(readSessions);
  return (
    <AppShell title="Dashboard" crumbs={["Home", "Dashboard"]}>
      <div className="space-y-6">
        <section className="bg-gradient-banner rounded-3xl border border-border p-8 shadow-soft">
          <p className="text-sm font-semibold text-primary">Training overview</p>
          <h2 className="mt-2 font-display text-3xl font-semibold">Welcome, {profileName}</h2>
          <p className="mt-2 text-muted-foreground">Practice compassionate communication in a guided care simulation.</p>
          <Button asChild className="mt-5 rounded-full bg-gradient-primary">
            <Link to="/"><MessagesSquare /> Open simulation</Link>
          </Button>
        </section>
        <div className="grid gap-5 md:grid-cols-2">
          <section className="card-surface p-6">
            <BarChart3 className="size-6 text-primary" />
            <h3 className="mt-3 font-display text-xl font-semibold">Sessions</h3>
            <p className="mt-1 text-3xl font-semibold text-primary">{sessionHistory.length + completed.length}</p>
            <p className="text-sm text-muted-foreground">Saved and sample sessions in your history.</p>
          </section>
          <section className="card-surface p-6">
            <ClipboardList className="size-6 text-primary" />
            <h3 className="mt-3 font-display text-xl font-semibold">Session history</h3>
            <p className="mt-1 text-sm text-muted-foreground">Review sample sessions and scores.</p>
            <Button asChild variant="outline" className="mt-4 rounded-full"><Link to="/history">View history</Link></Button>
          </section>
        </div>
      </div>
    </AppShell>
  );
}

export function HistoryPage() {
  const [query, setQuery] = useState("");
  const [completed] = useState(readSessions);
  const rows = [...completed, ...sessionHistory].filter((s) => `${s.patient} ${s.scenario} ${s.id}`.toLowerCase().includes(query.toLowerCase().trim()));
  return (
    <AppShell title="Session History" crumbs={["Home", "Session History"]}>
      <section className="card-surface p-6">
        <h2 className="font-display text-2xl font-semibold">Training sessions</h2>
        <p className="mt-1 text-sm text-muted-foreground">Your saved sessions and sample training history. Scores are simulated.</p>
        <div className="relative my-5 max-w-md">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input aria-label="Search sessions" placeholder="Search sessions" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
        </div>
        <div className="space-y-3">
          {rows.map((s) => (
            <article key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted p-4">
              <div><h3 className="font-semibold">{s.patient}</h3><p className="text-sm">{s.scenario}</p><p className="text-xs text-muted-foreground">{s.sample && <span className="mr-2 inline-flex rounded-full bg-secondary px-2 py-0.5 font-semibold text-primary">Sample</span>}{s.id} · {s.date} · {s.duration}</p></div>
              <div className="text-right"><p className="font-semibold text-primary">{typeof s.score === "number" ? `${s.score}/100` : "Not assessed"}</p><p className="text-xs text-muted-foreground">{s.status}</p></div>
            </article>
          ))}
          {!rows.length && <p className="text-sm text-muted-foreground">No matching sessions.</p>}
        </div>
      </section>
    </AppShell>
  );
}

export function SettingsPage() {
  const [name, setName] = useState(readProfileName);
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    localStorage.setItem("careconnect-display-name", name.trim());
    window.dispatchEvent(new Event("careconnect-profile"));
    toast.success("Profile saved on this device");
  };
  return (
    <AppShell title="Settings" crumbs={["Home", "Settings"]}>
      <section className="card-surface max-w-xl p-6">
        <h2 className="font-display text-2xl font-semibold">Profile settings</h2>
        <form onSubmit={save} className="mt-5 space-y-4">
          <div className="space-y-2"><Label htmlFor="display-name">Display name</Label><Input id="display-name" value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <Button type="submit" className="rounded-full">Save settings</Button>
        </form>
      </section>
    </AppShell>
  );
}
