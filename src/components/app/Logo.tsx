import { Link } from "@tanstack/react-router";
import { HeartHandshake } from "lucide-react";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-3 px-1" aria-label="CareConnect AI home">
      <span className="bg-gradient-primary flex size-11 shrink-0 items-center justify-center rounded-2xl text-primary-foreground shadow-elegant">
        <HeartHandshake className="size-6" aria-hidden />
      </span>
      <span>
        <span className="block font-display text-xl font-semibold leading-tight">CareConnect AI</span>
        <span className="block text-xs text-muted-foreground">Care training studio</span>
      </span>
    </Link>
  );
}
