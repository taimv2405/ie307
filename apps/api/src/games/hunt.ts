import {
  type GamePlayer,
  HUNT_OBJECT_IDS,
  HUNT_ROUNDS,
  type HuntObjectId,
  type HuntState,
} from "@ie307/contracts";

export const ROUND_MS = 60_000;
/** Long enough to read which word it was before the next one. */
export const REVEAL_MS = 4_500;

/** A simulated learner has no camera, so they "find" things after a while. */
const BOT_FINDS_CHANCE = 0.75;
const BOT_MIN_MS = 18_000;
const BOT_MAX_MS = 52_000;

export type HuntMatch = {
  players: GamePlayer[];
  state: HuntState;
  /** Drawn at the start, so nothing comes up twice. */
  targets: HuntObjectId[];
};

export function drawTargets(
  random: () => number = Math.random,
): HuntObjectId[] {
  return HUNT_OBJECT_IDS.map((id) => ({ id, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ id }) => id);
}

export function startHunt(targets: HuntObjectId[]): HuntState {
  return {
    round: 1,
    phase: "searching",
    targetId: targets[0],
    foundById: null,
    skippedByIds: [],
    past: [],
  };
}

/** Ends the round, with a point for whoever found it. */
export function endRound(
  { players, state }: HuntMatch,
  foundById: number | null,
) {
  state.phase = "reveal";
  state.foundById = foundById;
  state.past.push({ targetId: state.targetId, foundById });
  const finder = players.find(({ id }) => id === foundById);
  if (finder) finder.score += 1;
}

/** Returns whether both players now want another object. */
export function voteToSkip(
  { players, state }: HuntMatch,
  playerId: number,
): boolean {
  if (!state.skippedByIds.includes(playerId)) {
    state.skippedByIds.push(playerId);
  }
  return state.skippedByIds.length === players.length;
}

/** The winner's id, "draw", or null when there is another round to play. */
export function getHuntResult({
  players: [first, second],
  state,
}: HuntMatch): number | "draw" | null {
  const roundsLeft = HUNT_ROUNDS - state.round;
  const lead = Math.abs(first.score - second.score);
  if (lead <= roundsLeft && roundsLeft > 0) return null;
  if (lead === 0) return "draw";
  return first.score > second.score ? first.id : second.id;
}

export function startNextRound({ state, targets }: HuntMatch) {
  state.round += 1;
  state.phase = "searching";
  state.targetId = targets[(state.round - 1) % targets.length];
  state.foundById = null;
  state.skippedByIds = [];
}

/** When a simulated learner finds it, or null when they do not. */
export function planBotFind(random: () => number = Math.random): number | null {
  return random() < BOT_FINDS_CHANCE
    ? BOT_MIN_MS + random() * (BOT_MAX_MS - BOT_MIN_MS)
    : null;
}
