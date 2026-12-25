import type { GameState, RoomGamesResponse } from "@ie307/contracts";
import {
  type QueryClient,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { fetchRoomGames } from "./games-api";

/** Only a safety net, changes normally arrive over the socket. */
const RUNNING_REFETCH_MS = 6_000;

export type RoomGames = RoomGamesResponse & {
  /** When the current turn, round or invitation ends, on this device's clock. */
  endsAt: number | null;
};

function getKey(roomId: string) {
  return ["roomGames", roomId] as const;
}

function getEndsAt(game: GameState | null) {
  return game?.endsInMs == null ? null : Date.now() + game.endsInMs;
}

/** Whether this state is older than one that has already been shown. */
export function isOutdated(next: GameState, current: GameState | null) {
  return current?.id === next.id && current.revision >= next.revision;
}

/** Shows a new state of the game, unless a newer one came first. */
export function putGame(queryClient: QueryClient, game: GameState) {
  queryClient.setQueryData<RoomGames>(getKey(game.roomId), (previous) => {
    if (!previous || isOutdated(game, previous.game)) return undefined;
    const isGone = game.status === "cancelled";
    // An old invitation must not take the place of the next one.
    if (isGone && previous.game && previous.game.id !== game.id) {
      return undefined;
    }
    return {
      ...previous,
      game: isGone ? null : game,
      endsAt: getEndsAt(isGone ? null : game),
    };
  });
  if (game.status === "finished") {
    void queryClient.invalidateQueries({ queryKey: getKey(game.roomId) });
  }
}

export function useRoomGames(roomId: string) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: getKey(roomId),
    queryFn: async (): Promise<RoomGames> => {
      const response = await fetchRoomGames(roomId);
      const current = queryClient.getQueryData<RoomGames>(getKey(roomId));
      return current && response.game && isOutdated(response.game, current.game)
        ? { ...current, record: response.record }
        : { ...response, endsAt: getEndsAt(response.game) };
    },
    refetchInterval: ({ state }) =>
      state.data?.game && state.data.game.status !== "finished"
        ? RUNNING_REFETCH_MS
        : false,
    // Someone may have been challenged while the chat was closed.
    refetchOnMount: "always",
    retry: 1,
  });
}
