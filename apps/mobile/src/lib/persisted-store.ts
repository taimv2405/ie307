import { isRunningInExpoGo } from "expo";
import { Platform, TurboModuleRegistry } from "react-native";
import type { MMKV } from "react-native-mmkv";
import type { ZodType } from "zod";
import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";

import { logger } from "@/lib/logger";

type KeyValueBackend = Pick<
  MMKV,
  "getString" | "set" | "remove" | "contains" | "getAllKeys"
>;

function createMemoryBackend(): KeyValueBackend {
  const store = new Map<string, string>();
  return {
    getString: (key) => store.get(key),
    set: (key, value) => {
      store.set(key, String(value));
    },
    remove: (key) => store.delete(key),
    contains: (key) => store.has(key),
    getAllKeys: () => [...store.keys()],
  };
}

function createWebStorageBackend(): KeyValueBackend {
  const storage =
    typeof globalThis !== "undefined" && "localStorage" in globalThis
      ? globalThis.localStorage
      : null;
  if (!storage) {
    return createMemoryBackend();
  }
  return {
    getString: (key) => storage.getItem(key) ?? undefined,
    set: (key, value) => {
      storage.setItem(key, String(value));
    },
    remove: (key) => {
      const existed = storage.getItem(key) !== null;
      storage.removeItem(key);
      return existed;
    },
    contains: (key) => storage.getItem(key) !== null,
    getAllKeys: () => Object.keys(storage),
  };
}

/** Expo Go does not have MMKV. */
function createExpoGoBackend(): KeyValueBackend {
  try {
    const { Storage } =
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("expo-sqlite/kv-store") as typeof import("expo-sqlite/kv-store");
    // Opens the database, which is where it would fail.
    Storage.getLengthSync();
    return {
      getString: (key) => Storage.getItemSync(key) ?? undefined,
      set: (key, value) => Storage.setItemSync(key, String(value)),
      remove: (key) => Storage.removeItemSync(key),
      contains: (key) => Storage.getItemSync(key) !== null,
      getAllKeys: () => Storage.getAllKeysSync(),
    };
  } catch {
    return createMemoryBackend();
  }
}

function createStorageBackend(): KeyValueBackend {
  if (Platform.OS === "web") {
    return createWebStorageBackend();
  }
  if (isRunningInExpoGo()) {
    return createExpoGoBackend();
  }
  if (TurboModuleRegistry?.get?.("NitroModules") == null) {
    return createMemoryBackend();
  }
  try {
    const { createMMKV } =
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("react-native-mmkv") as typeof import("react-native-mmkv");
    return createMMKV({ id: "app-storage" });
  } catch {
    return createMemoryBackend();
  }
}

const mmkv = createStorageBackend();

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

/** Moves saved data to a new name, unless there is something there already. */
export function moveSavedData(from: string, to: string) {
  const value = mmkv.getString(from);
  if (value === undefined || mmkv.contains(to)) return;
  mmkvStorage.setItem(to, value);
  mmkvStorage.removeItem(from);
}

export function getSavedNames() {
  return mmkv.getAllKeys();
}

export function readSavedData<T>(name: string, schema: ZodType<T>): T | null {
  const value = mmkv.getString(name);
  if (value === undefined) return null;
  try {
    return schema.parse(JSON.parse(value));
  } catch (error) {
    logger.error(`persisted-store: discarding invalid "${name}"`, error);
    mmkvStorage.removeItem(name);
    return null;
  }
}

export function writeSavedData(name: string, value: unknown) {
  mmkvStorage.setItem(name, JSON.stringify(value));
}

export function removeSavedData(isRemoved: (name: string) => boolean) {
  for (const name of mmkv.getAllKeys().filter(isRemoved)) {
    mmkvStorage.removeItem(name);
  }
}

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
              logger.error(`persisted-store: discarding unreadable "${name}"`);
              mmkvStorage.removeItem(name);
            }
            // The store can have held the data of another account before.
            return { ...current, ...initialState };
          }
          const result = schema.safeParse(persisted);
          if (!result.success) {
            logger.error(
              `persisted-store: discarding invalid "${name}"`,
              result.error,
            );
            mmkvStorage.removeItem(name);
            return { ...current, ...initialState };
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
