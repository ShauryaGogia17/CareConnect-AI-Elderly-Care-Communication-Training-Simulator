import { createContext, useContext, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  ChevronRight,
  History,
  LayoutDashboard,
  LifeBuoy,
  Menu,
  MessagesSquare,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { images, notifications, student } from "@/lib/mock-data";
import { Logo } from "./Logo";
import { useProfileName } from "@/hooks/use-profile";
import { TrainerSupportDialog } from "./TrainerSupportDialog";

const TrainerSupportContext = createContext<() => void>(() => {});
export const useTrainerSupport = () => useContext(TrainerSupportContext);

type NavTo = "/dashboard" | "/" | "/history" | "/settings";
const navItems: { label: string; icon: LucideIcon; to?: NavTo }[] = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/dashboard" },
  { label: "Simulation", icon: MessagesSquare, to: "/" },
  { label: "Session History", icon: History, to: "/history" },
  { label: "Trainer Support", icon: LifeBuoy },
  { label: "Settings", icon: Settings, to: "/settings" },
];

const itemClass = (active: boolean) =>
  cn(
    "group flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
    active
      ? "bg-gradient-primary text-primary-foreground shadow-elegant"
      : "text-muted-foreground hover:translate-x-0.5 hover:bg-secondary hover:text-secondary-foreground",
  );

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const profileName = useProfileName();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const openSupport = useTrainerSupport();

  return (
    <div className="flex h-full flex-col gap-6 p-5">
      <Logo />
      <nav aria-label="Main" className="flex flex-1 flex-col gap-1.5">
        <p className="px-3.5 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          Training
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          if (!item.to) {
            return (
              <button
                key={item.label}
                type="button"
                className={itemClass(false)}
                onClick={() => {
                  onNavigate?.();
                  openSupport();
                }}
              >
                <Icon className="size-4.5 shrink-0" aria-hidden />
                {item.label}
              </button>
            );
          }
          const active = pathname === item.to;
          return (
            <Link
              key={item.label}
              to={item.to}
              className={itemClass(active)}
              aria-current={active ? "page" : undefined}
              {...(onNavigate ? { onClick: onNavigate } : {})}
            >
              <Icon className="size-4.5 shrink-0" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="rounded-2xl bg-cream p-4 text-xs text-cream-foreground">
        <p className="font-semibold">Practice Compassion.</p>
        <p>Build Understanding. Preserve Dignity.</p>
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-border p-3">
        <img
          src={images.student}
          alt=""
          className="size-10 shrink-0 rounded-full object-cover"
          loading="lazy"
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{profileName}</p>
          <p className="truncate text-xs text-muted-foreground">{student.role}</p>
        </div>
      </div>
    </div>
  );
}

export function AppShell({
  title,
  crumbs,
  children,
}: {
  title: string;
  crumbs: string[];
  children: ReactNode;
}) {
  const profileName = useProfileName();
  const [supportOpen, setSupportOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <TrainerSupportContext.Provider value={() => setSupportOpen(true)}>
      <div className="min-h-screen bg-background">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-sidebar lg:block">
          <SidebarBody />
        </aside>

        <div className="lg:pl-64">
          <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur-md">
            <div className="flex items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger asChild>
                  <button
                    type="button"
                    aria-label="Open menu"
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-secondary lg:hidden"
                  >
                    <Menu className="size-5" aria-hidden />
                  </button>
                </SheetTrigger>
                <SheetContent side="left" className="w-72 bg-sidebar p-0">
                  <SheetTitle className="sr-only">Navigation</SheetTitle>
                  <SidebarBody onNavigate={() => setMobileOpen(false)} />
                </SheetContent>
              </Sheet>

              <div className="min-w-0 flex-1">
                <h1 className="truncate font-display text-xl font-semibold sm:text-2xl">{title}</h1>
                <nav aria-label="Breadcrumb" className="hidden sm:block">
                  <ol className="flex items-center gap-1 text-xs text-muted-foreground">
                    {crumbs.map((c, i) => (
                      <li key={c} className="flex items-center gap-1">
                        {i > 0 && <ChevronRight className="size-3" aria-hidden />}
                        <span
                          className={cn(i === crumbs.length - 1 && "font-medium text-foreground")}
                        >
                          {c}
                        </span>
                      </li>
                    ))}
                  </ol>
                </nav>
              </div>

              <span className="hidden shrink-0 items-center gap-2 rounded-full border border-success/25 bg-success-soft px-3 py-1.5 text-xs font-semibold text-success md:inline-flex">
                <ShieldCheck className="size-3.5" aria-hidden />
                Training Environment
                <span className="size-1.5 animate-pulse rounded-full bg-success" />
              </span>

              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    aria-label="Notifications"
                    className="relative flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-primary"
                  >
                    <Bell className="size-4.5" aria-hidden />
                    <span className="absolute top-2 right-2.5 size-2 rounded-full bg-primary ring-2 ring-card" />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-80 rounded-2xl p-2">
                  <p className="px-3 py-2 text-sm font-semibold">Notifications</p>
                  <ul>
                    {notifications.map((n) => (
                      <li key={n.id} className="rounded-xl px-3 py-2.5 hover:bg-muted">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-medium">{n.title}</p>
                          <span className="shrink-0 text-[11px] text-muted-foreground">
                            {n.time}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">{n.body}</p>
                      </li>
                    ))}
                  </ul>
                </PopoverContent>
              </Popover>

              <img
                src={images.student}
                alt={profileName}
                className="size-10 shrink-0 rounded-full object-cover ring-2 ring-secondary"
              />
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
      <TrainerSupportDialog open={supportOpen} onOpenChange={setSupportOpen} />
    </TrainerSupportContext.Provider>
  );
}
