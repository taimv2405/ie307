import {
  activityPhrasesSchema,
  type ActivityPhrase,
  type CustomActivity,
  type LearningLanguage,
  type TodayAction,
  todayActionSchema,
  type TodayState,
  todayStateSchema,
} from "@ie307/contracts";
import { z } from "zod";

import { createPersistedStore } from "@/lib/persisted-store";

const accountSchema = z.object({
  /** What the server last answered, null before the first answer. */
  state: todayStateSchema.nullable(),
  /** What the learner did that the server has not confirmed, oldest first. */
  pending: z.array(todayActionSchema),
});
type Account = z.infer<typeof accountSchema>;

const EMPTY_ACCOUNT: Account = { state: null, pending: [] };

/** Nothing one learner did may ever be sent for another one. */
export function getAccountKey(
  userId: string | undefined,
  language: LearningLanguage,
) {
  return `${userId ?? ""}:${language}`;
}

/** Kept on the device, so the packs open without a connection. */
export const useTodayStore = createPersistedStore({
  name: "today",
  version: 1,
  schema: z.object({ accounts: z.record(z.string(), accountSchema) }),
  initialState: { accounts: {} as Record<string, Account> },
  actions: (set, get) => {
    function update(key: string, change: (account: Account) => Account) {
      const { accounts } = get();
      const account = accounts[key] ?? EMPTY_ACCOUNT;
      set({ accounts: { ...accounts, [key]: change(account) } });
    }

    return {
      enqueue(key: string, action: TodayAction) {
        update(key, ({ state, pending }) => ({
          state,
          pending: [...pending, action],
        }));
      },
      /** The answer covers the first `sentCount` pending actions. */
      receive(key: string, state: TodayState, sentCount: number) {
        update(key, ({ pending }) => ({
          state,
          pending: pending.slice(sentCount),
        }));
      },
      /** Shows a new activity before the next answer of the server lists it. */
      addActivity(key: string, activity: CustomActivity) {
        update(key, ({ state, pending }) => ({
          state: state && {
            ...state,
            activities: [activity, ...state.activities],
          },
          pending,
        }));
      },
      discard(key: string, count: number) {
        update(key, ({ state, pending }) => ({
          state,
          pending: pending.slice(count),
        }));
      },
    };
  },
});

export function selectAccount(key: string) {
  return ({ accounts }: { accounts: Record<string, Account> }) =>
    accounts[key] ?? EMPTY_ACCOUNT;
}

const NO_PHRASES: ActivityPhrase[] = [];

/** Kept per account too, some phrases were written for one learner. */
export const usePhraseStore = createPersistedStore({
  name: "activityPhrases",
  version: 1,
  schema: z.object({ accounts: z.record(z.string(), activityPhrasesSchema) }),
  initialState: { accounts: {} as Record<string, ActivityPhrase[]> },
  actions: (set, get) => ({
    save(key: string, phrases: ActivityPhrase[]) {
      set({ accounts: { ...get().accounts, [key]: phrases } });
    },
    add(key: string, phrases: ActivityPhrase[]) {
      const { accounts } = get();
      const ids = new Set(phrases.map(({ id }) => id));
      const others = (accounts[key] ?? NO_PHRASES).filter(
        ({ id }) => !ids.has(id),
      );
      set({ accounts: { ...accounts, [key]: [...others, ...phrases] } });
    },
  }),
});

export function selectPhrases(key: string) {
  return ({ accounts }: { accounts: Record<string, ActivityPhrase[]> }) =>
    accounts[key] ?? NO_PHRASES;
}
