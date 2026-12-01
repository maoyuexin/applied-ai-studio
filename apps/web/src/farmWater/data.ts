import raw from "./idalou-pivot.json";

export interface NoteCheck { ok: boolean; unknown: string[]; issues: string[]; words: number[] }
export type ReasonFlag = "full" | "stressed";
export interface WeekNote { en: string; es: string; seconds: number; check: NoteCheck; reasonFlag: ReasonFlag | null; allowed: number[] }
export interface Week {
  week: number; start: string; end: string; stage: string;
  waterLeftIn: number; stressLineIn: number; needIn: number; rainIn: number; forecastNeedIn: number; forecastRainIn: number;
  pumpIn: number; pumpedSoFarIn: number; allowanceLeftIn: number; spentSoFar: number; stressDaysSoFar: number;
  note: WeekNote | null;
}
export interface Day { date: string; waterLeftIn: number; stressLineIn: number; rainIn: number; stressed: boolean }
export interface Ledger { key: string; label: string; returnPerAcre: number; pumpedIn: number; lintLb: number; stressDays: number; pivotAcreFeet: number }
export interface Season {
  id: string; label: string; year: number; planted: string; dates: Record<string, string>;
  weeks: Week[]; days: Day[]; totals: { needIn: number; rainCountedIn: number; rainIn: number }; ledgers: Ledger[]; flaggedWeeks: number[];
}
export interface FarmData {
  about: string;
  field: { name: string; acres: number; lat: number; lon: number; soil: string; bucketIn: number; stressLineIn: number; wellInPerWeek: number; efficiency: number; allowanceIn: number; pumpCostPerIn: number; lintPricePerLb: number };
  writer: { model: string; provider: string; recordedAt: string; systemPrompt: string; notes: number; pass: number; flagged: number };
  reasonReview: Record<ReasonFlag, { question: string; ours: string }>;
  seasons: Season[];
}

export const FARM = raw as unknown as FarmData;
export const SEASONS = FARM.seasons;

export function seasonById(id: string | null | undefined): Season {
  return SEASONS.find((s) => s.id === id) ?? SEASONS[0];
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** ISO day → "Mon Jun 4". Dates are calendar days; they are read in UTC so no time zone shifts them. */
export function fmtDay(iso: string, weekday = true): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return `${weekday ? `${DAYS[d.getUTCDay()]} ` : ""}${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}
export const monthOf = (iso: string) => MONTHS[new Date(`${iso}T12:00:00Z`).getUTCMonth()];
export const dayOfMonth = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDate();

export const inch = (v: number, digits = 1) => `${v.toFixed(digits)} in.`;
export const dollars = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(Math.round(v)).toLocaleString("en-US")}`;
export const pumpWord = (v: number) => (v === 0 ? "0" : v === 0.5 ? "½ inch" : v === 1 ? "1 inch" : `${v} in.`);

/** Real-world time of a sign-off, in the viewer's time zone. */
export function fmtRecorded(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const h = date.getHours();
  const time = `${h % 12 || 12}:${String(date.getMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
  return `${DAYS[date.getDay()]} ${MONTHS[date.getMonth()]} ${date.getDate()} · ${time}, ${date.getFullYear()}`;
}

// ---------- number checks, the same rule as the lesson page ----------
// A number in the note is fine when it is one of the facts the writer was given (a trailing ".0" may be dropped).
const NUM = /(?<![\w.])(\d+(?:[.,]\d+)?|½)(?![\w])/g;

export interface Span { text: string; mark: "ok" | "bad" | null }

export function markNumbers(text: string, allowed: number[]): Span[] {
  const out: Span[] = [];
  let last = 0;
  for (const m of text.matchAll(NUM)) {
    const v = m[1] === "½" ? 0.5 : Number(m[1].replace(",", "."));
    if (m.index > last) out.push({ text: text.slice(last, m.index), mark: null });
    out.push({ text: m[0], mark: allowed.some((a) => Math.abs(a - v) < 1e-6) ? "ok" : "bad" });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), mark: null });
  return out;
}

export function numbersIn(text: string): number[] {
  return [...text.matchAll(NUM)].map((m) => (m[1] === "½" ? 0.5 : Number(m[1].replace(",", "."))));
}

export const FACT_ROWS: Array<{ label: string; key: keyof Week; new?: boolean }> = [
  { label: "Water left in the root zone", key: "waterLeftIn" },
  { label: "Stress line", key: "stressLineIn" },
  { label: "Crop need this week (forecast)", key: "forecastNeedIn" },
  { label: "Rain this week (forecast)", key: "forecastRainIn" },
  { label: "Optimizer: pump this week", key: "pumpIn", new: true },
  { label: "Pumped so far", key: "pumpedSoFarIn" },
  { label: "Allowance left", key: "allowanceLeftIn" },
];
