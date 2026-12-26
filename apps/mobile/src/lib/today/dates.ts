import { useSyncExternalStore } from "react";
import { AppState } from "react-native";

/** The local calendar day, so a late night still counts as the same evening. */
export function toDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function getNextDay(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return toDateKey(new Date(year, month - 1, day + 1));
}

/** 1 for tomorrow, below 0 for a day that has passed. */
export function getDaysUntil(dateKey: string, today: string) {
  return Math.round((Date.parse(dateKey) - Date.parse(today)) / 86_400_000);
}

export const getTodayKey = () => toDateKey(new Date());

function subscribeToAppState(onChange: () => void) {
  const subscription = AppState.addEventListener("change", onChange);
  return () => subscription.remove();
}

/** Moves on when the app comes back to the front after midnight. */
export function useTodayKey() {
  return useSyncExternalStore(subscribeToAppState, getTodayKey, getTodayKey);
}
