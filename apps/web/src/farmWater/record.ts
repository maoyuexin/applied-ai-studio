import { useCallback, useEffect, useState } from "react";

export type Verdict = "approve" | "edit" | "hold";
export interface Signoff {
  id: string;
  seasonId: string;
  week: number;
  verdict: Verdict;
  signer: string;
  note: string;
  edits?: { en: string; es: string };
  at: string;
}

export const VERDICT_TEXT: Record<Verdict, string> = { approve: "Approved as written", edit: "Approved with edits", hold: "Held for a call" };

const KEY = "farm-water-signoffs-v1";
const SIGNER_KEY = "farm-water-signer-v1";

// The record lives in this browser only: it is the class's own log, not a service. Storage may be unavailable
// (private window, cleared data), so every read and write is guarded and the desk still works without it.
function load(): Signoff[] {
  try {
    const text = window.localStorage.getItem(KEY);
    const parsed = text ? (JSON.parse(text) as unknown) : [];
    return Array.isArray(parsed) ? (parsed as Signoff[]) : [];
  } catch {
    return [];
  }
}
function save(entries: Signoff[]) {
  try { window.localStorage.setItem(KEY, JSON.stringify(entries)); } catch { /* storage unavailable */ }
}
export function loadSigner(): string {
  try { return window.localStorage.getItem(SIGNER_KEY) ?? ""; } catch { return ""; }
}
export function saveSigner(name: string) {
  try { window.localStorage.setItem(SIGNER_KEY, name); } catch { /* storage unavailable */ }
}

export function useSignoffs() {
  const [entries, setEntries] = useState<Signoff[]>(() => (typeof window === "undefined" ? [] : load()));
  useEffect(() => { save(entries); }, [entries]);
  const sign = useCallback((entry: Omit<Signoff, "id" | "at">) => {
    const full: Signoff = { ...entry, id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, at: new Date().toISOString() };
    setEntries((current) => [...current, full]);
    return full;
  }, []);
  const clear = useCallback(() => setEntries([]), []);
  return { entries, sign, clear };
}

/** The latest sign-off for a week, if any. */
export function signoffFor(entries: Signoff[], seasonId: string, week: number): Signoff | null {
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    if (entries[i].seasonId === seasonId && entries[i].week === week) return entries[i];
  }
  return null;
}
