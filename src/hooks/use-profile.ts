import { useSyncExternalStore } from "react";
import { student } from "@/lib/mock-data";

const key = "careconnect-display-name";
export function readProfileName() {
  try {
    const saved = localStorage.getItem(key);
    return !saved || saved === "Gogia Praveen" ? student.name : saved;
  }
  catch { return student.name; }
}
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("careconnect-profile", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("careconnect-profile", callback);
  };
}
export function useProfileName() {
  return useSyncExternalStore(subscribe, readProfileName, () => student.name);
}
