import { createRootRoute, createRoute, createRouter, Outlet, Link } from "@tanstack/react-router";
import { SimulationProvider } from "@/components/app/SimulationProvider";
import { Toaster } from "@/components/ui/sonner";
import { SimulationPage } from "@/pages/SimulationPage";
import { DashboardPage, HistoryPage, SettingsPage } from "@/pages/TrainingPages";

const root = createRootRoute({
  component: () => <SimulationProvider><Outlet /><Toaster position="top-right" richColors closeButton /></SimulationProvider>,
  notFoundComponent: () => (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4">
      <h1 className="font-display text-3xl">Page not found</h1>
      <Link to="/" className="text-primary underline">Return to simulation</Link>
    </main>
  ),
});
const simulation = createRoute({ getParentRoute: () => root, path: "/", component: SimulationPage });
const dashboard = createRoute({ getParentRoute: () => root, path: "/dashboard", component: DashboardPage });
const history = createRoute({ getParentRoute: () => root, path: "/history", component: HistoryPage });
const settings = createRoute({ getParentRoute: () => root, path: "/settings", component: SettingsPage });

export const router = createRouter({ routeTree: root.addChildren([simulation, dashboard, history, settings]) });
declare module "@tanstack/react-router" {
  interface Register { router: typeof router }
}
