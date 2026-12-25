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

export const getTodayKey = () => toDateKey(new Date());

function subscribeToDay(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout>;

  function update() {
    clearTimeout(timer);
    const now = new Date();
    const midnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );
    timer = setTimeout(update, midnight.getTime() - now.getTime());
    onChange();
  }

  update();
  const subscription = AppState.addEventListener("change", update);
  return () => {
    clearTimeout(timer);
    subscription.remove();
  };
}

/** Moves on at midnight, also when the app was in the background then. */
export function useTodayKey() {
  return useSyncExternalStore(subscribeToDay, getTodayKey, getTodayKey);
}
