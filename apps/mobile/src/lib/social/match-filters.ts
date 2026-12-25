import {
  type MatchFilters,
  matchFiltersSchema,
  type MatchPlace,
  NO_MATCH_FILTERS,
} from "@ie307/contracts";

import { useAuthUser } from "@/lib/auth";
import { keepPerAccount } from "@/lib/auth/per-account";
import { createPersistedStore } from "@/lib/persisted-store";

export const useMatchFiltersStore = createPersistedStore({
  name: "matchFilters",
  version: 1,
  schema: matchFiltersSchema,
  initialState: NO_MATCH_FILTERS,
  actions: (set) => ({
    change(changes: Partial<MatchFilters>) {
      set(changes);
    },
    reset() {
      set(NO_MATCH_FILTERS);
    },
  }),
});

keepPerAccount(useMatchFiltersStore);

/** Whether it only means something once the learner has set their own city. */
export function isNearMe(place: MatchPlace) {
  return place === "country" || place === "city";
}

/** The saved filters, minus what can't work without the learner's city. */
export function useMatchFilters(): MatchFilters {
  const hasCity = Boolean(useAuthUser()?.city);
  const levels = useMatchFiltersStore((state) => state.levels);
  const place = useMatchFiltersStore((state) => state.place);
  const goal = useMatchFiltersStore((state) => state.goal);
  const interests = useMatchFiltersStore((state) => state.interests);

  return {
    levels,
    place: isNearMe(place) && !hasCity ? "anywhere" : place,
    goal,
    interests,
  };
}

export function useMatchFiltersActions() {
  return useMatchFiltersStore((state) => state.actions);
}
