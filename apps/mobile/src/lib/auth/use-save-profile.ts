import { useQueryClient } from "@tanstack/react-query";

import { updateProfile, type UpdateProfilePayload } from "./auth-api";

const SHOWS_PROFILES = ["climbWeek", "socialProfile", "socialRooms"];

/** Saves changes to one's own profile and refreshes every list that shows it. */
export function useSaveProfile() {
  const queryClient = useQueryClient();

  return async (changes: UpdateProfilePayload) => {
    await updateProfile(changes);
    for (const key of SHOWS_PROFILES) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
}
