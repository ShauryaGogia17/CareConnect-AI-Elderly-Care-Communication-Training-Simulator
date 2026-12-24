import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Mic, Pause, Play, Send, Square, Volume2, VolumeX } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { images, type ChatMessage } from "@/lib/mock-data";
import type { SessionStatus } from "@/hooks/use-simulation";
import { useSpeechInput } from "@/hooks/use-speech-input";
import { useSpeechOutput } from "@/hooks/use-speech-output";
import { Waveform } from "./Waveform";

const statusMeta: Record<SessionStatus, { label: string; dot: string }> = {
  idle: { label: "Ready to begin", dot: "bg-success" },
  active: { label: "In conversation", dot: "bg-success animate-pulse" },
  paused: { label: "Paused", dot: "bg-warning" },
  escalated: { label: "Paused for wellbeing", dot: "bg-warning" },
  ended: { label: "Session ended", dot: "bg-muted-foreground" },
};

interface Props {
  status: SessionStatus;
  messages: ChatMessage[];
  typing: boolean;
  starting?: boolean;
  transitioning?: boolean;
  wellbeingPaused?: boolean;
  onStart: () => void;
  onTogglePause: () => void;
  onEnd: () => void;
  onSend: (text: string) => boolean | Promise<boolean>;
}

export function ChatPanel({
  status,
  messages,
  typing,
  starting = false,
  transitioning = false,
  wellbeingPaused = false,
  onStart,
  onTogglePause,
  onEnd,
  onSend,
}: Props) {
  const [draft, setDraft] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  const live = status === "active";
  const running = status === "active" || status === "paused";
  const escalated = status === "escalated";
  const meta = statusMeta[status];
  const output = useSpeechOutput(messages, status);
  const { playingId } = output;
  const speech = useSpeechInput(live && !typing && !starting && !transitioning, setDraft, (message) => toast.error(message));
  const recording = speech.state === "listening";
  const speechBusy = speech.state !== "idle";

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  const togglePlay = (m: ChatMessage) => {
    if (playingId === m.id) output.stop();
    else output.play(m);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const submitted = draft;
    const clear = () => setDraft((current) => current === submitted ? "" : current);
    const result = onSend(submitted);
    if (typeof result === "boolean") {
      if (result) clear();
    } else {
      void result.then((sent) => { if (sent) clear(); });
    }
  };

  const toggleMic = () => {
    if (!live) {
      toast.info(
        status === "paused" ? "Resume the session to continue" : "Start the simulation first",
      );
      return;
    }
    output.stop();
    speech.toggle(draft);
  };

  const waveLabel = escalated ? "Session paused" : speech.state === "requesting"
    ? "Requesting microphone…"
    : speech.state === "processing"
      ? "Processing speech…"
      : recording
        ? "Listening…"
        : playingId !== null
          ? "Margaret is speaking"
          : typing
            ? "Margaret is thinking…"
            : speech.supported ? "Voice ready" : "Voice unavailable";

  return (
    <section
      aria-label="Conversation with Margaret"
      className="card-surface flex min-h-[36rem] flex-col overflow-hidden"
    >
      <header className="flex flex-wrap items-center gap-3 border-b border-border p-4 sm:px-6">
        <div className="relative shrink-0">
          <img src={images.margaret} alt="" className="size-12 rounded-full object-cover" />
          <span
            className={cn(
              "absolute right-0 bottom-0 size-3.5 rounded-full ring-2 ring-card",
              meta.dot,
            )}
          />
        </div>
        <div className="min-w-40 flex-1">
          <h3 className="truncate font-display text-lg font-semibold">Margaret Wilson</h3>
          <p className="truncate text-xs font-medium text-muted-foreground" role="status">
            {starting ? "Starting session…" : transitioning ? "Updating session…" : meta.label}
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          {!running && (
            <Button
              onClick={onStart}
              className="bg-gradient-primary flex-1 rounded-full shadow-elegant transition-transform hover:scale-[1.02] sm:flex-none"
            >
              <Play aria-hidden /> {status === "ended" || escalated ? "Restart Simulation" : "Start Simulation"}
            </Button>
          )}
          {(running || escalated) && (
            <>
              {running && <Button
                variant="outline"
                onClick={onTogglePause}
                disabled={typing || starting || transitioning}
                className="flex-1 rounded-full sm:flex-none"
              >
                {status === "paused" ? <Play aria-hidden /> : <Pause aria-hidden />}
                {status === "paused" ? "Resume" : "Pause"}
              </Button>}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    disabled={typing || starting || transitioning}
                    className="flex-1 rounded-full border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive sm:flex-none"
                  >
                    <Square aria-hidden /> End Session
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-3xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="font-display text-xl">
                      End this session?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {escalated
                        ? "You can take a break and start a new session when you are ready."
                        : "Your conversation with Margaret will close and your feedback will be prepared. You can start a new session at any time."}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-full">{escalated ? "Cancel" : "Keep practising"}</AlertDialogCancel>
                    <AlertDialogAction onClick={onEnd} className="rounded-full">
                      End session
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
        </div>
      </header>

      <div
        ref={scroller}
        className="flex-1 space-y-4 overflow-y-auto bg-muted/40 p-4 sm:p-6"
        style={{ maxHeight: "30rem" }}
        aria-live="polite"
      >
        {status === "idle" && (
          <p className="mx-auto w-fit rounded-full bg-cream px-3 py-1 text-center text-[11px] font-semibold text-cream-foreground">
            Sample conversation · Press “Start Simulation” to begin your own
          </p>
        )}
        {messages.map((m) => {
          if (m.support) {
            return (
              <p key={m.id} role="status" className="rounded-2xl border border-border bg-cream p-4 text-sm leading-relaxed text-cream-foreground">
                {m.text}
              </p>
            );
          }
          if (m.sender === "system") {
            return (
              <p
                key={m.id}
                className="flex items-center gap-3 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
              >
                <span className="h-px flex-1 bg-border" />
                {m.text} · {m.time}
                <span className="h-px flex-1 bg-border" />
              </p>
            );
          }
          const mine = m.sender === "student";
          return (
            <div
              key={m.id}
              className={cn("animate-fade-up flex items-end gap-2.5", mine && "flex-row-reverse")}
            >
              <img
                src={mine ? images.student : images.margaret}
                alt=""
                className="size-8 shrink-0 rounded-full object-cover"
              />
              <div className={cn("flex max-w-[80%] flex-col gap-1", mine && "items-end")}>
                <div
                  className={cn(
                    "px-4 py-3 text-sm leading-relaxed shadow-soft",
                    mine
                      ? "bg-gradient-primary rounded-3xl rounded-br-md text-primary-foreground"
                      : "rounded-3xl rounded-bl-md border border-border bg-card text-card-foreground",
                  )}
                >
                  {m.text}
                </div>
                <div className="flex items-center gap-2 px-1 text-[11px] text-muted-foreground">
                  <span>{mine ? "You" : "Margaret"}</span>
                  <span aria-hidden>·</span>
                  <time>{m.time}</time>
                  {!mine && (
                    <button
                      type="button"
                      onClick={() => togglePlay(m)}
                      disabled={output.muted || !output.supported || speechBusy || escalated || wellbeingPaused}
                      aria-label={playingId === m.id ? "Stop audio" : "Play Margaret's message"}
                      aria-pressed={playingId === m.id}
                      className={cn(
                        "ml-1 inline-flex size-6 items-center justify-center rounded-full transition-colors hover:bg-secondary hover:text-primary",
                        playingId === m.id && "bg-secondary text-primary",
                      )}
                    >
                      {playingId === m.id ? (
                        <Square className="size-3" aria-hidden />
                      ) : (
                        <Volume2 className="size-3.5" aria-hidden />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {typing && (
          <div className="animate-fade-up flex items-end gap-2.5" aria-label="Margaret is typing">
            <img
              src={images.margaret}
              alt=""
              className="size-8 shrink-0 rounded-full object-cover"
            />
            <div className="flex gap-1 rounded-3xl rounded-bl-md border border-border bg-card px-4 py-4">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="typing-dot size-1.5 rounded-full bg-primary"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-border p-4 sm:px-6">
        <div className="mb-3 flex items-center gap-3 rounded-2xl bg-muted px-3 py-1.5">
          <span
            className={cn(
              "w-36 shrink-0 text-xs font-semibold",
              recording ? "text-destructive" : "text-muted-foreground",
            )}
          >
            <span role="status" aria-live="polite">{waveLabel}</span>
          </span>
          <button
            type="button"
            onClick={output.toggleMute}
            disabled={!output.supported}
            aria-label={output.muted ? "Unmute Margaret" : "Mute Margaret"}
            aria-pressed={output.muted}
            className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-primary disabled:opacity-50"
          >
            {output.muted || !output.supported ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />}
          </button>
          <Waveform
            active={recording || playingId !== null}
            tone={recording ? "recording" : "primary"}
          />
        </div>
        <form onSubmit={submit} className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMic}
            aria-label={speechBusy ? "Stop recording" : "Start voice recording"}
            aria-pressed={speechBusy}
            disabled={speech.state === "processing" || typing || escalated || starting || transitioning}
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-full border transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
              speechBusy
                ? "animate-pulse-ring border-destructive bg-destructive text-destructive-foreground"
                : "border-border bg-card text-primary hover:bg-secondary",
            )}
          >
            <Mic className="size-5" aria-hidden />
          </button>
          <label htmlFor="chat-input" className="sr-only">
            Your message to Margaret
          </label>
          <input
            id="chat-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            disabled={!live || speechBusy || typing || starting || transitioning}
            placeholder={
              live
                ? "Type a kind, clear message to Margaret…"
                : status === "paused" || escalated
                  ? "Session paused"
                  : "Start the simulation to reply…"
            }
            autoComplete="off"
            className="h-11 min-w-0 flex-1 rounded-full border border-input bg-card px-5 text-sm transition-shadow placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />
          <Button
            type="submit"
            size="icon-lg"
            aria-label="Send message"
            disabled={!draft.trim() || speechBusy || !live || typing || starting || transitioning}
            className="bg-gradient-primary size-11 shrink-0 rounded-full shadow-elegant"
          >
            <Send aria-hidden />
          </Button>
        </form>
      </div>
    </section>
  );
}
