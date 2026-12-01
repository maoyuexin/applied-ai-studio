import type { Week } from "./data";
import type { Signoff } from "./record";

export type WeekStatus = "upcoming" | "awaiting" | "read" | "approve" | "edit" | "hold";
export const STATUS_TEXT: Record<WeekStatus, string> = {
  upcoming: "Upcoming", awaiting: "Awaiting sign-off", read: "Read the reason", approve: "Approved", edit: "Approved with edits", hold: "Held",
};

/** A week's place at the desk: hidden until the clock reaches it, then awaiting (or flagged to read), then signed. */
export function weekStatus(week: Week, reached: boolean, signoff: Signoff | null): WeekStatus {
  if (!reached) return "upcoming";
  if (signoff) return signoff.verdict;
  return week.note?.reasonFlag ? "read" : "awaiting";
}
