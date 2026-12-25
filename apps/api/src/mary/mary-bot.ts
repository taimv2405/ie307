import type { JlptLevel, MaryHaunting, MaryPace } from "@ie307/contracts";
import {
  answerCall,
  type Dice,
  getCall,
  getOpenCall,
  getOther,
  isLooking,
  type MaryMatch,
  type MarySide,
  openLook,
  pick,
  placeCall,
  settleLook,
  startMatch,
} from "./mary-match.js";

const HEARS_RIGHT: Record<JlptLevel, number> = {
  N5: 0.45,
  N4: 0.55,
  N3: 0.66,
  N2: 0.77,
  N1: 0.86,
};
const KNOWN_WORD_BONUS = 0.25;
const MAX_CHANCE = 0.96;

const TURNS_IN_TIME: Record<JlptLevel, number> = {
  N5: 0.55,
  N4: 0.62,
  N3: 0.7,
  N2: 0.78,
  N1: 0.85,
};
const PICKS_NEW_WORD = 0.75;
const LIKES_GHOSTS = 0.6;

const ACCEPT_MS = 1_800;
const THINK_MS: Record<
  MaryPace,
  Record<"placing" | "answering" | "looking", [min: number, max: number]>
> = {
  live: {
    placing: [9_000, 24_000],
    answering: [11_000, 28_000],
    looking: [5_000, 12_000],
  },
  slow: {
    placing: [25_000, 90_000],
    answering: [30_000, 120_000],
    looking: [15_000, 40_000],
  },
};

export function chooseBotHaunting(random: () => number): MaryHaunting {
  return random() < LIKES_GHOSTS ? "ghost" : "cat";
}

function hasToAct(match: MaryMatch, bot: MarySide): boolean {
  if (match.status === "invited") return true;
  if (match.status !== "playing") return false;
  if (match.phase === "placing") {
    return !getCall(getOther(match, bot.playerId), match.round);
  }
  if (match.phase === "answering") {
    return getOpenCall(match, bot.playerId) !== null;
  }
  return match.phase === "looking" && isLooking(match, bot);
}

export function planBots(match: MaryMatch, { now, random }: Dice): void {
  for (const side of match.sides) {
    if (!side.isBot || side.botActsAt !== null || !hasToAct(match, side)) {
      continue;
    }
    if (match.phase === null || match.phase === "result") {
      side.botActsAt = now + ACCEPT_MS;
      continue;
    }
    const [min, max] = THINK_MS[match.pace][match.phase];
    side.botActsAt = Math.round(now + min + random() * (max - min));
  }
}

function act(match: MaryMatch, bot: MarySide, dice: Dice) {
  const { random } = dice;
  if (match.status === "invited") {
    startMatch(match, dice);
    return;
  }
  if (match.phase === "placing") {
    const target = getOther(match, bot.playerId);
    const unknown = target.offeredIds.filter(
      (id) => !target.knownIds.includes(id),
    );
    const choices =
      unknown.length > 0 && random() < PICKS_NEW_WORD
        ? unknown
        : target.offeredIds;
    placeCall(match, bot.playerId, pick(choices, random), false, dice);
  } else if (match.phase === "answering") {
    const call = getOpenCall(match, bot.playerId);
    if (!call) return;
    const bonus = bot.knownIds.includes(call.placeId) ? KNOWN_WORD_BONUS : 0;
    const chance = Math.min(MAX_CHANCE, HEARS_RIGHT[bot.level] + bonus);
    const wrong = bot.offeredIds.filter((id) => id !== call.placeId);
    answerCall(
      match,
      bot.playerId,
      random() < chance ? call.placeId : pick(wrong, random),
      dice,
    );
  } else if (match.phase === "looking") {
    openLook(match, bot.playerId, dice);
    settleLook(match, bot, random() < TURNS_IN_TIME[bot.level], dice);
  }
}

export function runBots(match: MaryMatch, dice: Dice): boolean {
  let hasChanged = false;
  for (const side of match.sides) {
    if (!side.isBot || side.botActsAt === null || dice.now < side.botActsAt) {
      continue;
    }
    side.botActsAt = null;
    if (!hasToAct(match, side)) continue;
    act(match, side, dice);
    hasChanged = true;
  }
  return hasChanged;
}
