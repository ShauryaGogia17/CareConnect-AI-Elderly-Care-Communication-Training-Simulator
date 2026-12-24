import { useState } from "react";
import { toast } from "sonner";
import { LifeBuoy, Mail, Phone, Send } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trainer } from "@/lib/mock-data";

const faqs = [
  {
    q: "What if Margaret becomes upset?",
    a: "Pause, lower your voice and acknowledge how she feels. You can step back from the task and return to it later — that is good care, not a failure.",
  },
  {
    q: "How is my session scored?",
    a: "Feedback looks at three areas: how clearly and warmly you communicate, whether you seek consent, and how well you protect dignity and independence.",
  },
  {
    q: "Can I repeat a simulation?",
    a: "Yes. Repeat any scenario as often as you like. Only sessions you choose to share are visible to your trainer.",
  },
];

export function TrainerSupportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [message, setMessage] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error("Please write a short message first");
      return;
    }
    setMessage("");
    onOpenChange(false);
    toast.success("Demo message submitted", { description: "Trainer messaging is simulated in this frontend." });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <DialogHeader>
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
            <LifeBuoy className="size-6" aria-hidden />
          </div>
          <DialogTitle className="font-display text-2xl">Trainer Support</DialogTitle>
          <DialogDescription>
            You're not doing this alone. Reach out whenever a scenario feels difficult.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-3 rounded-2xl bg-muted p-4">
          <span className="bg-gradient-primary flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-primary-foreground">
            {trainer.initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{trainer.name}</p>
            <p className="truncate text-xs text-muted-foreground">{trainer.role}</p>
          </div>
          <div className="flex shrink-0 gap-1 text-muted-foreground">
            <a href={`mailto:${trainer.email}`} aria-label="Email trainer" title="Email trainer">
              <Mail className="size-4" aria-hidden />
            </a>
            <a href={`tel:${trainer.phone.replace(/\s/g, "")}`} aria-label="Call trainer" title="Call trainer">
              <Phone className="size-4" aria-hidden />
            </a>
          </div>
        </div>
        <div className="space-y-1 text-sm text-muted-foreground">
          <a className="block break-all hover:underline" href={`mailto:${trainer.email}`}>{trainer.email}</a>
          <a className="block hover:underline" href={`tel:${trainer.phone.replace(/\s/g, "")}`}>{trainer.phone}</a>
        </div>

        <Accordion type="single" collapsible className="w-full">
          {faqs.map((f) => (
            <AccordionItem key={f.q} value={f.q}>
              <AccordionTrigger className="text-left text-sm">{f.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <form onSubmit={submit} className="space-y-3">
          <Label htmlFor="trainer-message">Message your trainer</Label>
          <Textarea
            id="trainer-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="I'd like some advice on…"
            rows={3}
            className="rounded-2xl"
          />
          <Button type="submit" className="w-full rounded-full">
            <Send aria-hidden /> Send message
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
