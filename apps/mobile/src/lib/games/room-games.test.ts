import type { GameState } from "@ie307/contracts";
import { QueryClient } from "@tanstack/react-query";

import { putGame, type RoomGames } from "./room-games";

const KEY = ["roomGames", "room"];

function toGame(changes: Partial<GameState>): GameState {
  return {
    id: "first",
    roomId: "room",
    kind: "hunt",
    revision: 3,
    status: "playing",
    invitedById: 1,
    players: [
      { id: 1, level: "N5", score: 0, lives: 0, hints: 0 },
      { id: 2, level: "N5", score: 0, lives: 0, hints: 0 },
    ],
    endsInMs: 20_000,
    turnMs: 60_000,
    winnerId: null,
    endReason: null,
    shiritori: null,
    hunt: null,
    stones: null,
    karuta: null,
    rally: null,
    ...changes,
  };
}

let queryClient: QueryClient;
const read = () => queryClient.getQueryData<RoomGames>(KEY);

beforeEach(() => {
  queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  });
  queryClient.setQueryData<RoomGames>(KEY, {
    game: toGame({}),
    record: { wins: 1, losses: 0, draws: 0 },
    endsAt: 5,
  });
});

it("shows a newer state and counts down on this device's clock", () => {
  jest.spyOn(Date, "now").mockReturnValue(1_000);
  putGame(queryClient, toGame({ revision: 4, endsInMs: 7_000 }));
  jest.restoreAllMocks();

  expect(read()).toMatchObject({ game: { revision: 4 }, endsAt: 8_000 });
});

it("ignores a state that arrives late", () => {
  putGame(queryClient, toGame({ revision: 2 }));
  putGame(queryClient, toGame({ revision: 3, endsInMs: 1 }));

  expect(read()).toMatchObject({ game: { revision: 3 }, endsAt: 5 });
});

it("removes a declined invitation, but not the game that came after it", () => {
  putGame(queryClient, toGame({ id: "old", status: "cancelled" }));
  expect(read()?.game?.id).toBe("first");

  putGame(queryClient, toGame({ revision: 4, status: "cancelled" }));
  expect(read()).toMatchObject({ game: null, endsAt: null });
});

it("asks for the new record once a game is over", () => {
  putGame(queryClient, toGame({ revision: 9, status: "finished" }));

  expect(queryClient.getQueryState(KEY)?.isInvalidated).toBe(true);
});
