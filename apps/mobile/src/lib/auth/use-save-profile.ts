import { useQueryClient } from "@tanstack/react-query";

import { useLearningPreferencesActions } from "@/lib/learning/preferences";

import { updateProfile, type UpdateProfilePayload } from "./auth-api";

const SHOWS_PROFILES = ["socialLeaderboard", "socialProfile", "socialRooms"];

/** Saves changes to one's own profile and refreshes every list that shows it. */
export function useSaveProfile() {
  const queryClient = useQueryClient();
  const { setLevel } = useLearningPreferencesActions();

  return async (changes: UpdateProfilePayload) => {
    await updateProfile(changes);
    if (changes.jlptLevel) setLevel(changes.jlptLevel);
    for (const key of SHOWS_PROFILES) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
}
