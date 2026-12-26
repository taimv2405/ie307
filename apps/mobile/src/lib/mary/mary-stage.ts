import type { MaryCallRecord, MaryState } from "@ie307/contracts";
import { create } from "zustand";

export type MaryStage =
  | "invited"
  | "ringing"
  | "listening"
  | "behind"
  | "searching"
  | "reveal"
  | "placing"
  | "waiting"
  | "over";

export type RingingCall = { key: string; kind: "call" | "behind" };

export function getRinging({
  id,
  round,
  status,
  phase,
  me,
}: MaryState): RingingCall | null {
  if (status !== "playing") return null;
  if (phase === "answering" && me.call) {
    return { key: `${id}:${round}:call`, kind: "call" };
  }
  if (phase === "looking" && me.look?.status === "called") {
    return { key: `${id}:${round}:behind`, kind: "behind" };
  }
  return null;
}

export function getUnseenRecord({
  me,
  pace,
  round,
  status,
  endReason,
}: MaryState): MaryCallRecord | null {
  if (status === "finished" && (endReason === "left" || me.hasSeenEnd)) {
    return null;
  }
  const last = me.calls.at(-1);
  if (!last || last.round <= me.seenRound) return null;
  return pace === "live" && last.round < round ? null : last;
}

export function getStage(
  game: MaryState,
  pickedUp: ReadonlySet<string>,
): MaryStage {
  if (game.status === "invited") return "invited";
  if (game.status !== "playing") {
    return getUnseenRecord(game) ? "reveal" : "over";
  }
  const ringing = getRinging(game);
  if (ringing) {
    if (!pickedUp.has(ringing.key)) return "ringing";
    return ringing.kind === "call" ? "listening" : "behind";
  }
  if (game.me.look?.status === "searching") return "searching";
  if (getUnseenRecord(game)) return "reveal";
  return game.me.hand ? "placing" : "waiting";
}

type CallStore = {
  pickedUp: ReadonlySet<string>;
  putOff: ReadonlySet<string>;
};

export const useMaryCalls = create<CallStore>(() => ({
  pickedUp: new Set(),
  putOff: new Set(),
}));

export function pickUp(key: string) {
  useMaryCalls.setState(({ pickedUp }) => ({
    pickedUp: new Set(pickedUp).add(key),
  }));
}

export function putOff(key: string) {
  useMaryCalls.setState(({ putOff: before }) => ({
    putOff: new Set(before).add(key),
  }));
}
