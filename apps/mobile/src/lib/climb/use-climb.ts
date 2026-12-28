import type {
  ClimbFloor,
  ClimbResponse,
  ClimbWishesResponse,
  LeaderboardScope,
} from "@ie307/contracts";
import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { useAuthUser } from "@/lib/auth";
import { logger } from "@/lib/logger";

import {
  buildBridge,
  fetchClimb,
  fetchWeek,
  fetchWishes,
  goToFloor,
} from "./climb-api";
import { getSavedClimb, saveClimb } from "./saved-climb";

const CLIMB_KEY = "climb";
const WEEK_KEY = "climbWeek";
const WISHES_KEY = "climbWishes";

export function useClimb() {
  const userId = useAuthUser()?.id;
  return useQuery({
    queryKey: [CLIMB_KEY, userId],
    queryFn: async ({ signal }) => {
      const climb = await fetchClimb(signal);
      saveClimb(userId, climb);
      return climb;
    },
    initialData: () => getSavedClimb(userId),
    initialDataUpdatedAt: 0,
    enabled: userId !== undefined,
    staleTime: 30_000,
    retry: 1,
  });
}

export function useWeekBoard(scope: LeaderboardScope) {
  const userId = useAuthUser()?.id;
  return useQuery({
    queryKey: [WEEK_KEY, userId, scope],
    queryFn: () => fetchWeek(scope),
    enabled: userId !== undefined,
    staleTime: 30_000,
    retry: 1,
  });
}

/** The river only tells its wishes to those who have reached it. */
export function useWishes(isAtRiver: boolean) {
  const userId = useAuthUser()?.id;
  return useQuery({
    queryKey: [WISHES_KEY, userId],
    queryFn: fetchWishes,
    enabled: isAtRiver && userId !== undefined,
    staleTime: 60_000,
    retry: 1,
  });
}

/** Everything that changes when somebody gets points. */
export function refreshClimb(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: [WEEK_KEY] });
  void queryClient.invalidateQueries({ queryKey: ["socialProfile"] });
  return queryClient.invalidateQueries({ queryKey: [CLIMB_KEY] });
}

/** The answer to each change is the climb as it is afterwards. */
function useClimbMutation<T>(change: (value: T) => Promise<ClimbResponse>) {
  const queryClient = useQueryClient();
  const userId = useAuthUser()?.id;
  return useMutation({
    // Offline it has to fail right away, not wait for a connection.
    networkMode: "always",
    mutationFn: change,
    onSuccess: (climb) => {
      queryClient.setQueryData([CLIMB_KEY, userId], climb);
      saveClimb(userId, climb);
      // A new floor also unlocks something, and has words to review.
      void queryClient.invalidateQueries({ queryKey: ["socialProfile"] });
    },
    onError: (error) => logger.error("Could not change the climb", error),
  });
}

export const useGoToFloor = () => useClimbMutation<ClimbFloor>(goToFloor);
export const useBuildBridge = () => useClimbMutation<number>(buildBridge);

export function useWishMutation<T>(
  change: (value: T) => Promise<ClimbWishesResponse>,
) {
  const queryClient = useQueryClient();
  const userId = useAuthUser()?.id;
  return useMutation({
    networkMode: "always",
    mutationFn: change,
    onSuccess: (wishes) => {
      queryClient.setQueryData([WISHES_KEY, userId], wishes);
    },
    onError: (error) => logger.error("Could not change a wish", error),
  });
}
