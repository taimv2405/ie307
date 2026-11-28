import Storage from "expo-sqlite/kv-store";
import type { ZodType } from "zod";

import { logger } from "@/lib/logger";

type StorageKey = "appLanguage" | "colorScheme";

export function createStorageItem<T extends string>(
  key: StorageKey,
  schema: ZodType<T>,
) {
  return {
    get(): T | undefined {
      let stored: string | null;
      try {
        stored = Storage.getItemSync(key);
      } catch (error) {
        logger.error(`storage: failed to read "${key}"`, error);
        return undefined;
      }
      const result = schema.safeParse(stored);
      return result.success ? result.data : undefined;
    },
    set(value: T) {
      Storage.setItem(key, value).catch((error: unknown) => {
        logger.error(`storage: failed to write "${key}"`, error);
      });
    },
  };
}
