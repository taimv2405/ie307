const MINUTE_S = 60;
const HOUR_S = 60 * MINUTE_S;

export type TimeLeft =
  | { unit: "clock"; text: string }
  | { unit: "minutes" | "hours"; count: number };

export function getTimeLeft(seconds: number): TimeLeft {
  if (seconds >= HOUR_S) {
    return { unit: "hours", count: Math.round(seconds / HOUR_S) };
  }
  if (seconds >= 10 * MINUTE_S) {
    return { unit: "minutes", count: Math.round(seconds / MINUTE_S) };
  }
  return {
    unit: "clock",
    text: `${Math.floor(seconds / MINUTE_S)}:${String(seconds % MINUTE_S).padStart(2, "0")}`,
  };
}
