import { cn } from "@/lib/utils";

const heights = [
  10, 18, 26, 14, 30, 22, 12, 28, 20, 32, 16, 24, 30, 12, 22, 28, 14, 26, 18, 32, 20, 12, 26, 16,
  30, 22, 14, 20,
];

export function Waveform({
  active,
  tone = "primary",
}: {
  active: boolean;
  tone?: "primary" | "recording";
}) {
  return (
    <div className="flex h-9 flex-1 items-center gap-[3px] overflow-hidden" aria-hidden>
      {heights.map((h, i) => (
        <span
          key={i}
          className={cn(
            "w-[3px] shrink-0 rounded-full transition-colors",
            tone === "recording" ? "bg-destructive" : "bg-primary",
            active ? "wave-bar" : "opacity-30",
          )}
          style={{
            height: active ? h : Math.max(4, h / 3),
            animationDelay: `${(i % 7) * 0.09}s`,
          }}
        />
      ))}
    </div>
  );
}
