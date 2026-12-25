import {
  type JlptLevel,
  MARY_EXTRA_ROUNDS,
  MARY_LISTENS,
  MARY_LOOK_MS,
  MARY_LOOK_TOLERANCE,
  MARY_PLACE_IDS,
  MARY_PLACES,
  MARY_RINGS,
  MARY_ROUNDS,
  type MaryEndReason,
  type MaryHaunting,
  type MaryPace,
  type MaryPhase,
  type MaryPlaceId,
} from "@ie307/contracts";

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

type Times = {
  invitation: number;
  placing: number;
  answering: number;
  openLook: number;
  result: number | null;
};

export const MARY_TIMES: Record<MaryPace, Times> = {
  live: {
    invitation: 60 * SECOND,
    placing: 75 * SECOND,
    answering: 60 * SECOND,
    openLook: 20 * SECOND,
    result: 8 * SECOND,
  },
  slow: {
    invitation: 24 * HOUR,
    placing: 12 * HOUR,
    answering: 12 * HOUR,
    openLook: 12 * HOUR,
    result: null,
  },
};

export const GRACE_MS = 1_500;
const OFFERED = 3;
const PLACES_PER_RING = 4;
const MIN_ANGLE = 110;
const MAX_ANGLE = 250;

export type MaryCall = {
  round: number;
  placeId: MaryPlaceId;
  isRecording: boolean;
  listens: number;
  isAnswered: boolean;
  answerId: MaryPlaceId | null;
  isRight: boolean;
};

export type MaryLook = {
  round: number;
  status: "called" | "searching" | "saved" | "failed";
  angle: number;
  closesAt: number;
};

export type MarySide = {
  playerId: number;
  level: JlptLevel;
  isBot: boolean;
  haunting: MaryHaunting;
  distance: number;
  score: number;
  hasRescue: boolean;
  isCaught: boolean;
  rings: MaryPlaceId[][];
  knownIds: MaryPlaceId[];
  offeredIds: MaryPlaceId[];
  calls: MaryCall[];
  look: MaryLook | null;
  seenRound: number;
  hasSeenEnd: boolean;
  botActsAt: number | null;
};

export type MaryMatch = {
  pace: MaryPace;
  status: "invited" | "playing" | "finished" | "cancelled";
  round: number;
  phase: MaryPhase | null;
  phaseMs: number | null;
  deadline: number | null;
  sides: [MarySide, MarySide];
  winnerId: number | null;
  endReason: MaryEndReason | null;
};

export type Dice = { now: number; random: () => number };

type NewPlayer = {
  id: number;
  level: JlptLevel;
  isBot: boolean;
  haunting: MaryHaunting;
};

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  return items
    .map((item) => ({ item, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
}

function drawMap(random: () => number): MaryPlaceId[][] {
  return Array.from({ length: MARY_RINGS }, (_, index) =>
    shuffle(
      MARY_PLACE_IDS.filter((id) => MARY_PLACES[id].ring === index + 1),
      random,
    ).slice(0, PLACES_PER_RING),
  );
}

function toSide({ id, level, isBot, haunting }: NewPlayer): MarySide {
  return {
    playerId: id,
    level,
    isBot,
    haunting,
    distance: MARY_RINGS,
    score: 0,
    hasRescue: true,
    isCaught: false,
    rings: [],
    knownIds: [],
    offeredIds: [],
    calls: [],
    look: null,
    seenRound: 0,
    hasSeenEnd: false,
    botActsAt: null,
  };
}

export function createMatch(
  pace: MaryPace,
  players: [NewPlayer, NewPlayer],
  { now }: Dice,
): MaryMatch {
  return {
    pace,
    status: "invited",
    round: 0,
    phase: null,
    phaseMs: MARY_TIMES[pace].invitation,
    deadline: now + MARY_TIMES[pace].invitation,
    sides: [toSide(players[0]), toSide(players[1])],
    winnerId: null,
    endReason: null,
  };
}

export function getSide(match: MaryMatch, playerId: number): MarySide {
  return match.sides.find((side) => side.playerId === playerId)!;
}

export function getOther(match: MaryMatch, playerId: number): MarySide {
  return match.sides.find((side) => side.playerId !== playerId)!;
}

export function getCall(side: MarySide, round: number): MaryCall | undefined {
  return side.calls.find((call) => call.round === round);
}

export function startMatch(match: MaryMatch, dice: Dice) {
  match.status = "playing";
  for (const side of match.sides) side.rings = drawMap(dice.random);
  startRound(match, dice);
}

export function cancelMatch(match: MaryMatch) {
  match.status = "cancelled";
  match.phaseMs = null;
  match.deadline = null;
  for (const side of match.sides) side.botActsAt = null;
}

function enterPhase(
  match: MaryMatch,
  phase: MaryPhase,
  ms: number,
  now: number,
) {
  match.phase = phase;
  match.phaseMs = ms;
  match.deadline = now + ms;
  for (const side of match.sides) side.botActsAt = null;
}

function startRound(match: MaryMatch, { now, random }: Dice) {
  match.round += 1;
  for (const side of match.sides) {
    const lastId = side.calls.at(-1)?.placeId;
    side.offeredIds = shuffle(
      side.rings[side.distance - 1].filter((id) => id !== lastId),
      random,
    ).slice(0, OFFERED);
  }
  enterPhase(match, "placing", MARY_TIMES[match.pace].placing, now);
}

export function placeCall(
  match: MaryMatch,
  callerId: number,
  placeId: MaryPlaceId,
  isRecording: boolean,
  dice: Dice,
): boolean {
  const target = getOther(match, callerId);
  if (
    match.status !== "playing" ||
    match.phase !== "placing" ||
    getCall(target, match.round) ||
    !target.offeredIds.includes(placeId)
  ) {
    return false;
  }
  target.calls.push({
    round: match.round,
    placeId,
    isRecording,
    listens: 0,
    isAnswered: false,
    answerId: null,
    isRight: false,
  });
  if (match.sides.every((side) => getCall(side, match.round))) {
    enterPhase(match, "answering", MARY_TIMES[match.pace].answering, dice.now);
  }
  return true;
}

export function getOpenCall(
  match: MaryMatch,
  playerId: number,
): MaryCall | null {
  if (match.status !== "playing" || match.phase !== "answering") return null;
  const call = getCall(getSide(match, playerId), match.round);
  return call && !call.isAnswered ? call : null;
}

export function listenToCall(match: MaryMatch, playerId: number): boolean {
  const call = getOpenCall(match, playerId);
  if (!call || call.listens >= MARY_LISTENS) return false;
  call.listens += 1;
  return true;
}

export function answerCall(
  match: MaryMatch,
  playerId: number,
  answerId: MaryPlaceId | null,
  dice: Dice,
): boolean {
  const call = getOpenCall(match, playerId);
  const side = getSide(match, playerId);
  if (!call || (answerId !== null && !side.offeredIds.includes(answerId))) {
    return false;
  }
  call.isAnswered = true;
  call.answerId = answerId;
  call.isRight = answerId === call.placeId;
  if (!side.knownIds.includes(call.placeId)) side.knownIds.push(call.placeId);
  if (call.isRight) side.score += 1;
  else side.distance -= 1;

  if (match.sides.every((each) => getCall(each, match.round)?.isAnswered)) {
    startLooking(match, dice);
  }
  return true;
}

function startLooking(match: MaryMatch, dice: Dice) {
  const { now, random } = dice;
  const openMs = MARY_TIMES[match.pace].openLook;
  for (const side of match.sides) {
    if (side.distance > 0) continue;
    if (!side.hasRescue) {
      side.isCaught = true;
      continue;
    }
    side.hasRescue = false;
    side.look = {
      round: match.round,
      status: "called",
      angle: Math.round(MIN_ANGLE + random() * (MAX_ANGLE - MIN_ANGLE)),
      closesAt: now + openMs,
    };
  }
  if (match.sides.some((side) => isLooking(match, side))) {
    enterPhase(match, "looking", openMs, now);
    match.deadline = null;
  } else {
    endRound(match, dice);
  }
}

export function isLooking(match: MaryMatch, { look }: MarySide): boolean {
  return (
    look?.round === match.round &&
    (look.status === "called" || look.status === "searching")
  );
}

export function openLook(
  match: MaryMatch,
  playerId: number,
  { now }: Dice,
): boolean {
  const side = getSide(match, playerId);
  if (
    match.status !== "playing" ||
    match.phase !== "looking" ||
    !isLooking(match, side) ||
    side.look!.status !== "called"
  ) {
    return false;
  }
  side.look!.status = "searching";
  side.look!.closesAt = now + MARY_LOOK_MS;
  return true;
}

export function closeLook(
  match: MaryMatch,
  playerId: number,
  heading: number | null,
  dice: Dice,
): boolean {
  const side = getSide(match, playerId);
  if (
    match.status !== "playing" ||
    match.phase !== "looking" ||
    !isLooking(match, side) ||
    side.look!.status !== "searching"
  ) {
    return false;
  }
  const { angle } = side.look!;
  const turn = heading === null ? 180 : Math.abs(heading - angle) % 360;
  settleLook(
    match,
    side,
    Math.min(turn, 360 - turn) <= MARY_LOOK_TOLERANCE,
    dice,
  );
  return true;
}

export function settleLook(
  match: MaryMatch,
  side: MarySide,
  isSaved: boolean,
  dice: Dice,
) {
  side.look!.status = isSaved ? "saved" : "failed";
  side.botActsAt = null;
  if (isSaved) side.distance = 1;
  else side.isCaught = true;
  if (!match.sides.some((each) => isLooking(match, each))) {
    endRound(match, dice);
  }
}

type Outcome = { winnerId: number | null; reason: MaryEndReason };

function compare(match: MaryMatch, key: "score" | "distance"): number | null {
  const [first, second] = match.sides;
  if (first[key] === second[key]) return null;
  return first[key] > second[key] ? first.playerId : second.playerId;
}

export function getOutcome(match: MaryMatch): Outcome | null {
  const free = match.sides.filter(({ isCaught }) => !isCaught);
  if (free.length === 1)
    return { winnerId: free[0].playerId, reason: "caught" };
  if (free.length === 0) {
    const winnerId = compare(match, "score");
    return { winnerId, reason: winnerId === null ? "draw" : "caught" };
  }
  if (match.round < MARY_ROUNDS) return null;
  const winnerId = compare(match, "distance");
  if (winnerId !== null) return { winnerId, reason: "farther" };
  return match.round < MARY_ROUNDS + MARY_EXTRA_ROUNDS
    ? null
    : { winnerId: null, reason: "draw" };
}

function endRound(match: MaryMatch, dice: Dice) {
  const outcome = getOutcome(match);
  if (outcome) {
    finish(match, outcome);
    return;
  }
  const resultMs = MARY_TIMES[match.pace].result;
  if (resultMs === null) startRound(match, dice);
  else enterPhase(match, "result", resultMs, dice.now);
}

function finish(match: MaryMatch, { winnerId, reason }: Outcome) {
  match.status = "finished";
  match.phase = null;
  match.phaseMs = null;
  match.deadline = null;
  match.winnerId = winnerId;
  match.endReason = reason;
  for (const side of match.sides) side.botActsAt = null;
}

export function leaveMatch(match: MaryMatch, playerId: number): boolean {
  if (match.status === "invited") {
    cancelMatch(match);
    return true;
  }
  if (match.status !== "playing") return false;
  finish(match, {
    winnerId: getOther(match, playerId).playerId,
    reason: "left",
  });
  return true;
}

export function markSeen(
  match: MaryMatch,
  playerId: number,
  { round, isEnd }: { round: number; isEnd: boolean },
  dice: Dice,
): boolean {
  const side = getSide(match, playerId);
  const isFinished = match.status === "finished";
  const lastRound =
    isFinished || match.phase === "result" ? match.round : match.round - 1;
  if (round > lastRound || (isEnd && !isFinished)) return false;
  side.seenRound = Math.max(side.seenRound, round);
  if (isEnd) side.hasSeenEnd = true;
  if (
    match.phase === "result" &&
    match.sides.every((each) => each.isBot || each.seenRound >= match.round)
  ) {
    startRound(match, dice);
  }
  return true;
}

export function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

function settleDeadline(match: MaryMatch, dice: Dice): boolean {
  const isOver = (at: number | null) =>
    at !== null && dice.now >= at + GRACE_MS;
  if (match.status === "invited") {
    if (!isOver(match.deadline)) return false;
    cancelMatch(match);
    return true;
  }
  if (match.status !== "playing") return false;
  if (match.phase === "looking") {
    const late = match.sides.find(
      (side) => isLooking(match, side) && isOver(side.look!.closesAt),
    );
    if (!late) return false;
    settleLook(match, late, false, dice);
    return true;
  }
  if (!isOver(match.deadline)) return false;
  const { round } = match;
  if (match.phase === "placing") {
    for (const side of match.sides) {
      if (getCall(side, round)) continue;
      const callerId = getOther(match, side.playerId).playerId;
      placeCall(
        match,
        callerId,
        pick(side.offeredIds, dice.random),
        false,
        dice,
      );
    }
  } else if (match.phase === "answering") {
    for (const side of match.sides) {
      if (!getCall(side, round)?.isAnswered) {
        answerCall(match, side.playerId, null, dice);
      }
    }
  } else {
    startRound(match, dice);
  }
  return true;
}

export function settleDeadlines(match: MaryMatch, dice: Dice): boolean {
  let hasChanged = false;
  while (settleDeadline(match, dice)) hasChanged = true;
  return hasChanged;
}

export function getWakeAt(match: MaryMatch): number | null {
  if (match.status !== "invited" && match.status !== "playing") return null;
  const times = match.sides.flatMap((side) => [
    ...(side.botActsAt === null ? [] : [side.botActsAt]),
    ...(match.phase === "looking" && isLooking(match, side)
      ? [side.look!.closesAt + GRACE_MS]
      : []),
  ]);
  if (match.deadline !== null) times.push(match.deadline + GRACE_MS);
  return times.length > 0 ? Math.min(...times) : null;
}
