import type { MaryState } from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { create } from "zustand";

import { useAuthUser } from "@/lib/auth";

import { fetchMaryGames, fetchRoomMary } from "./mary-api";

const REFETCH_MS = { live: 8_000, slow: 60_000 } as const;

export type MaryEntry = {
  game: MaryState;
  endsAt: number | null;
  lookEndsAt: number | null;
};

type MaryGames = { entries: Record<string, MaryEntry | undefined> };

export const useMaryGames = create<MaryGames>(() => ({ entries: {} }));

const isOpen = ({ status }: MaryState) =>
  status === "invited" || status === "playing";

export function isStale(next: MaryState, current: MaryState | undefined) {
  if (!current) return false;
  if (next.id === current.id) return next.revision <= current.revision;
  return isOpen(current) && !isOpen(next) && next.me.id === current.me.id;
}

const toEndsAt = (ms: number | null | undefined) =>
  ms == null ? null : Date.now() + ms;

function setEntry(roomId: string, entry: MaryEntry | undefined) {
  useMaryGames.setState(({ entries }) => ({
    entries: { ...entries, [roomId]: entry },
  }));
}

export function putMary(game: MaryState) {
  const current = useMaryGames.getState().entries[game.roomId]?.game;
  if (isStale(game, current)) return;
  setEntry(
    game.roomId,
    game.status === "cancelled"
      ? undefined
      : {
          game,
          endsAt: toEndsAt(game.endsInMs),
          lookEndsAt: toEndsAt(game.me.look?.endsInMs),
        },
  );
}

export async function loadMaryGames() {
  const { games } = await fetchMaryGames();
  for (const game of games) putMary(game);
  return null;
}

function useMyId() {
  return Number(useAuthUser()?.id ?? -1);
}

export function useMyMaryGames(): MaryEntry[] {
  const myId = useMyId();
  const entries = useMaryGames((s) => s.entries);
  return Object.values(entries).filter(
    (entry): entry is MaryEntry => entry?.game.me.id === myId,
  );
}

export function useRoomMary(roomId: string) {
  const myId = useMyId();
  const entry = useMaryGames((s) => s.entries[roomId]);
  const mine = entry?.game.me.id === myId ? entry : undefined;
  const refetchMs =
    mine && isOpen(mine.game) ? REFETCH_MS[mine.game.pace] : false;

  const query = useQuery({
    queryKey: ["roomMary", roomId, myId],
    queryFn: async () => {
      const before = useMaryGames.getState().entries[roomId];
      const { game } = await fetchRoomMary(roomId);
      if (game) {
        putMary(game);
      } else if (useMaryGames.getState().entries[roomId] === before) {
        setEntry(roomId, undefined);
      }
      return game?.id ?? null;
    },
    refetchInterval: refetchMs,
    refetchOnMount: "always",
    retry: 1,
  });
  return { entry: mine, query };
}
