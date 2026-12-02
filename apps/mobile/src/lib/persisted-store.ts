import { createMMKV } from "react-native-mmkv";
import type { ZodType } from "zod";
import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";

import { logger } from "@/lib/logger";

const mmkv = createMMKV({ id: "app-storage" });

const mmkvStorage: StateStorage = {
  getItem: (name) => mmkv.getString(name) ?? null,
  setItem: (name, value) => {
    try {
      mmkv.set(name, value);
    } catch (error) {
      logger.error(`persisted-store: failed to write "${name}"`, error);
    }
  },
  removeItem: (name) => {
    try {
      mmkv.remove(name);
    } catch (error) {
      logger.error(`persisted-store: failed to remove "${name}"`, error);
    }
  },
};

type PersistedStoreOptions<TState extends object, TActions extends object> = {
  name: string;
  version: number;
  schema: ZodType<TState>;
  initialState: TState;
  actions: (
    set: (partial: Partial<TState>) => void,
    get: () => TState,
  ) => TActions;
  migrate?: (persistedState: unknown, version: number) => TState;
};

export function createPersistedStore<
  TState extends object,
  TActions extends object,
>({
  name,
  version,
  schema,
  initialState,
  actions,
  migrate,
}: PersistedStoreOptions<TState, TActions>) {
  type Store = TState & { actions: TActions };

  return create<Store>()(
    persist(
      (set, get) => ({
        ...initialState,
        actions: actions(
          (partial) => set(partial as Partial<Store>),
          () => get(),
        ),
      }),
      {
        name,
        version,
        storage: createJSONStorage(() => mmkvStorage),
        partialize: ({ actions: _actions, ...state }) => state,
        migrate: migrate as
          ((persistedState: unknown, version: number) => Store) | undefined,
        merge: (persisted, current) => {
          if (persisted === undefined) {
            if (mmkv.contains(name)) {
              logger.error(
                `persisted-store: discarding unreadable "${name}"`,
                undefined,
              );
              mmkvStorage.removeItem(name);
            }
            return current;
          }
          const result = schema.safeParse(persisted);
          if (!result.success) {
            logger.error(
              `persisted-store: discarding invalid "${name}"`,
              result.error,
            );
            mmkvStorage.removeItem(name);
            return current;
          }
          return { ...current, ...result.data };
        },
        onRehydrateStorage: () => (_state, error) => {
          if (error) {
            logger.error(`persisted-store: failed to read "${name}"`, error);
            mmkvStorage.removeItem(name);
          }
        },
      },
    ),
  );
}
