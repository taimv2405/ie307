import type { StoreApi } from "zustand";
import type { PersistOptions } from "zustand/middleware";

import { moveSavedData } from "@/lib/persisted-store";

import { useAuthStore } from "./index";

type PersistedStore<T> = Pick<StoreApi<T>, "getState"> & {
  persist: {
    getOptions: () => Partial<PersistOptions<T, unknown>>;
    setOptions: (options: Partial<PersistOptions<T, unknown>>) => void;
    rehydrate: () => Promise<void> | void;
  };
};

/**
 * Gives every account on this device its own copy of a persisted store. What
 * was saved before that goes to whoever is signed in first.
 */
export function keepPerAccount<T>(store: PersistedStore<T>) {
  const sharedName = store.persist.getOptions().name ?? "";
  let loadedId: string | undefined;

  function load(userId: string | undefined) {
    if (userId === undefined || userId === loadedId) return;
    loadedId = userId;
    const name = `${sharedName}:${userId}`;
    moveSavedData(sharedName, name);
    store.persist.setOptions({ name });
    void store.persist.rehydrate();
  }

  load(useAuthStore.getState().user?.id);
  useAuthStore.subscribe(({ user }) => load(user?.id));
}
