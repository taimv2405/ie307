import {
  type ActivityPhrase,
  LEARNING_LANGUAGES,
  type TodayAction,
} from "@ie307/contracts";
import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useAuthUser } from "@/lib/auth";
import { useLearningLanguage } from "@/lib/learning/learning-language";
import { useLearningPreferences } from "@/lib/learning/preferences";

import { applyAction, combineStreaks, EMPTY_TODAY } from "./apply-action";
import { getTodayKey } from "./dates";
import { syncAllLanguages } from "./sync-today";
import { fetchPhrases, postActivity } from "./today-api";
import {
  getAccountKey,
  selectAccount,
  selectPhrases,
  usePhraseStore,
  useTodayStore,
} from "./today-store";

const RETRY_PENDING_MS = 30_000;
const PHRASES_STALE_MS = 60 * 60 * 1000;

function useAccountKey() {
  return getAccountKey(useAuthUser()?.id, useLearningLanguage());
}

/** Everything about the current language, with unsent changes included. */
export function useToday() {
  const { state, pending } = useTodayStore(selectAccount(useAccountKey()));
  return pending.reduce(applyAction, state ?? EMPTY_TODAY);
}

function useAccounts() {
  const userId = useAuthUser()?.id;
  const accounts = useTodayStore((state) => state.accounts);
  return LEARNING_LANGUAGES.map((language) =>
    selectAccount(getAccountKey(userId, language))({ accounts }),
  );
}

export function useStreakState() {
  return combineStreaks(useAccounts());
}

export function useActivityPhrases() {
  return usePhraseStore(selectPhrases(useAccountKey()));
}

/** Records what the learner did; it reaches the server when it can. */
export function useTodayDispatch() {
  const queryClient = useQueryClient();
  const key = useAccountKey();
  const enqueue = useTodayStore((state) => state.actions.enqueue);

  return (action: TodayAction) => {
    enqueue(key, action);
    void queryClient.invalidateQueries({ queryKey: ["today"] });
  };
}

/** Has phrases written for an activity that has no ready-made ones. */
export function useCreateActivity() {
  const key = useAccountKey();
  const language = useLearningLanguage();
  const { level } = useLearningPreferences();
  const addPhrases = usePhraseStore((state) => state.actions.add);
  const addActivity = useTodayStore((state) => state.actions.addActivity);

  return useMutation({
    // Offline it has to fail right away, not wait for a connection.
    networkMode: "always",
    mutationFn: (text: string) => postActivity({ language, level, text }),
    onSuccess: ({ activity, phrases }) => {
      addPhrases(key, phrases);
      addActivity(key, activity);
    },
  });
}

export function useSaveWord() {
  const key = useAccountKey();
  const addPhrases = usePhraseStore((state) => state.actions.add);
  const dispatch = useTodayDispatch();

  return (phrase: ActivityPhrase) => {
    addPhrases(key, [phrase]);
    dispatch({ type: "saveWord", phraseId: phrase.id, date: getTodayKey() });
  };
}

export function useUnsaveWord() {
  const dispatch = useTodayDispatch();
  return (phraseId: string) => dispatch({ type: "unsaveWord", phraseId });
}

/** Keeps the saved data up to date while a screen that needs it is open. */
export function useTodaySync() {
  const userId = useAuthUser()?.id;
  const language = useLearningLanguage();
  const key = useAccountKey();
  const account = useTodayStore(selectAccount(key));
  const savePhrases = usePhraseStore((state) => state.actions.save);
  const knownPhrases = useActivityPhrases();
  const hasPhrases = knownPhrases.length > 0;
  const hasPending = useAccounts().some(({ pending }) => pending.length > 0);

  const today = useQuery({
    queryKey: ["today", userId, language],
    queryFn: userId
      ? async () => {
          await syncAllLanguages(userId, language);
          return true;
        }
      : skipToken,
    refetchInterval: hasPending ? RETRY_PENDING_MS : false,
  });
  // One more activity, typed here or on another phone, brings new phrases.
  const activityCount = account.state?.activities.length ?? 0;
  const knownIds = new Set(knownPhrases.map(({ id }) => id));
  const missingIds = hasPhrases
    ? (account.state?.cards ?? [])
        .map(({ phraseId }) => phraseId)
        .filter((id) => !knownIds.has(id))
    : [];
  const phrases = useQuery({
    queryKey: [
      "activityPhrases",
      userId,
      language,
      activityCount,
      missingIds.join(),
    ],
    queryFn: userId
      ? async () => {
          savePhrases(key, await fetchPhrases(language));
          return true;
        }
      : skipToken,
    staleTime: PHRASES_STALE_MS,
  });

  const queries = [today, phrases];
  const isFailing = queries.some((query) => query.isError || query.isPaused);

  return {
    isReady: account.state !== null && hasPhrases,
    isFailing,
    hasUnsent: hasPending && isFailing,
    retry: () => {
      for (const query of queries) {
        void query.refetch();
      }
    },
  };
}
