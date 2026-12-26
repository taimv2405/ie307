import type { Friendship } from "@ie307/contracts";
import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { logger } from "@/lib/logger";

import {
  addFriend,
  fetchFriends,
  openFriendChat,
  removeFriend,
} from "./social-api";

const FRIENDS_KEY = ["socialFriends"];
/** Friends come and go online. */
const REFRESH_MS = 60_000;

export function useFriends() {
  return useQuery({
    queryKey: FRIENDS_KEY,
    queryFn: fetchFriends,
    staleTime: 30_000,
    refetchInterval: REFRESH_MS,
    retry: 1,
  });
}

/** Undefined until it is known. */
export function useFriendship(userId: number): Friendship | undefined {
  const { data } = useFriends();
  if (!data) return undefined;
  if (data.friends.some(({ id }) => id === userId)) return "friends";
  if (data.requests.some(({ id }) => id === userId)) return "received";
  return data.sentIds.includes(userId) ? "sent" : "none";
}

/** Everything on screen that depends on who is a friend. */
export function refreshFriends(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ["climb"] });
  void queryClient.invalidateQueries({ queryKey: ["climbWeek"] });
  void queryClient.invalidateQueries({ queryKey: ["socialMatchPreview"] });
  return queryClient.invalidateQueries({ queryKey: FRIENDS_KEY });
}

/** Pending until the lists are up to date, so buttons change only once. */
export function useChangeFriendship(userId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    // Offline it has to fail right away, not wait for a connection.
    networkMode: "always",
    mutationFn: (change: "add" | "remove") =>
      change === "add" ? addFriend(userId) : removeFriend(userId),
    onSuccess: () => refreshFriends(queryClient),
    onError: (error) => logger.error("Could not change a friendship", error),
  });
}

export function useOpenFriendChat() {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: "always",
    mutationFn: openFriendChat,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
    },
    onError: (error) => logger.error("Could not open a chat", error),
  });
}
