import { createContext, useContext, type ReactNode } from "react";
import { useSimulation } from "@/hooks/use-simulation";

type Simulation = ReturnType<typeof useSimulation>;
const SimulationContext = createContext<Simulation | null>(null);

export function SimulationProvider({ children }: { children: ReactNode }) {
  const simulation = useSimulation();
  return <SimulationContext.Provider value={simulation}>{children}</SimulationContext.Provider>;
}

export function useCurrentSimulation() {
  const simulation = useContext(SimulationContext);
  if (!simulation) throw new Error("SimulationProvider is required");
  return simulation;
}
