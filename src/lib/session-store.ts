import { sessionHistory } from "./mock-data";

const key = "careconnect-sessions";
export type SessionRecord = Omit<(typeof sessionHistory)[number], "score" | "sample"> & {
  score: number | null;
  sample?: boolean;
};

export function readSessions(): SessionRecord[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(stored)) return [];
    return stored.flatMap((value): SessionRecord[] => {
      if (!value || typeof value !== "object") return [];
      const record = value as Record<string, unknown>;
      if (["id", "patient", "scenario", "date", "duration", "status"].some((field) => typeof record[field] !== "string")) return [];
      return [{
        id: record.id as string,
        patient: record.patient as string,
        scenario: record.scenario as string,
        date: record.date as string,
        duration: record.duration as string,
        score: typeof record.score === "number" && Number.isFinite(record.score) ? record.score : null,
        status: record.status as string,
        sample: false,
      }];
    });
  } catch { return []; }
}

export function saveSession(record: SessionRecord) {
  try {
    localStorage.setItem(key, JSON.stringify([record, ...readSessions()]));
  } catch {
    // The simulation still works when browser storage is unavailable.
  }
}
