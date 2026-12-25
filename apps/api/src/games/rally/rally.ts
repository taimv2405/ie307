import {
  attachRally,
  createRallySentence,
  type GamePlayer,
  isRallyOrder,
  isRallySpecial,
  JLPT_LEVELS,
  type JlptLevel,
  judgeRally,
  listRallyPieces,
  RALLY_NOUNS,
  RALLY_SPECIALS,
  RALLY_VERBS,
  type RallyArrow,
  type RallyChunkId,
  type RallyMistake,
  type RallyPiece,
  type RallySentence,
  type RallySpecial,
  type RallyState,
} from "@ie307/contracts";

export const ACT_MS: Record<JlptLevel, number> = {
  N5: 40_000,
  N4: 36_000,
  N3: 32_000,
  N2: 28_000,
  N1: 24_000,
};
export const RETURN_MS = 2_000;
export const MIN_ACT_MS = 10_000;
export const ATTACH_MS = 30_000;
export const REVEAL_MS = 9_000;
export const POINTS_TO_WIN = 3;
export const MAX_OFFERS = 5;
export const MAX_HITS = 20;

export type RallyMatch = { players: GamePlayer[]; state: RallyState };

export function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  return items
    .map((item) => ({ item, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
}

export function getGoal(level: JlptLevel, partnerLevel: JlptLevel): number {
  const behind = JLPT_LEVELS.indexOf(partnerLevel) - JLPT_LEVELS.indexOf(level);
  if (behind >= 4) return 1;
  return behind >= 2 ? 2 : POINTS_TO_WIN;
}

export function getActMs(level: JlptLevel, hits: number): number {
  const returns = Math.max(0, hits - 1);
  return Math.max(MIN_ACT_MS, ACT_MS[level] - returns * RETURN_MS);
}

export function drawSentence(random: () => number): RallySentence {
  const [doer, target] = shuffle(RALLY_NOUNS, random);
  return createRallySentence(pick(RALLY_VERBS, random), doer, target);
}

export function drawOffers(
  sentence: RallySentence,
  owned: RallySpecial[],
  random: () => number,
): RallyPiece[] {
  const fitting = listRallyPieces(sentence);
  const specials = shuffle(owned, random).flatMap((special) => {
    const pieces = fitting.filter(({ type }) => type === special);
    return pieces.length > 0 ? [pick(pieces, random)] : [];
  });
  const modifiers = shuffle(
    fitting.filter(({ type }) => type === "modifier"),
    random,
  );
  return [...specials, ...modifiers].slice(0, MAX_OFFERS);
}

function startAttaching(
  { state }: RallyMatch,
  playerId: number,
  random: () => number,
) {
  const side = state.sides.find((other) => other.playerId === playerId)!;
  state.turn += 1;
  state.phase = "attach";
  state.activeId = playerId;
  state.offers = drawOffers(state.sentence, side.owned, random);
}

export function startRally(
  players: GamePlayer[],
  starterId: number,
  random: () => number = Math.random,
): RallyState {
  const state: RallyState = {
    turn: 0,
    phase: "attach",
    activeId: starterId,
    hits: 0,
    sentence: drawSentence(random),
    offers: null,
    sides: players.map(({ id, level }) => ({
      playerId: id,
      goal: getGoal(level, players.find((player) => player.id !== id)!.level),
      owned: [pick(RALLY_SPECIALS, random)],
    })),
    readyIds: [],
    past: [],
  };
  startAttaching({ players, state }, starterId, random);
  return state;
}

function getOther({ players }: RallyMatch, playerId: number): GamePlayer {
  return players.find(({ id }) => id !== playerId)!;
}

export function getGain(
  { pieces }: RallySentence,
  owned: RallySpecial[],
): RallySpecial | null {
  const specials = pieces.filter(isRallySpecial).map(({ type }) => type);
  const last = pieces.at(-1);
  const candidates =
    last && isRallySpecial(last) ? [last.type] : specials.toReversed();
  return candidates.find((special) => !owned.includes(special)) ?? null;
}

function endPoint(
  match: RallyMatch,
  loserId: number,
  arrows: RallyArrow[],
  mistake: RallyMistake | null,
) {
  const { state } = match;
  const winner = getOther(match, loserId);
  const side = state.sides.find(({ playerId }) => playerId === loserId)!;
  const gained = getGain(state.sentence, side.owned);
  if (gained) side.owned.push(gained);
  winner.score += 1;
  state.past.push({
    sentence: state.sentence,
    winnerId: winner.id,
    loserId,
    arrows,
    mistake,
    gained,
  });
  state.turn += 1;
  state.phase = "reveal";
  state.activeId = loserId;
  state.offers = null;
  state.readyIds = [];
}

function isUp(
  { state }: RallyMatch,
  phase: RallyState["phase"],
  playerId: number,
  turn: number,
) {
  return (
    state.phase === phase && state.activeId === playerId && state.turn === turn
  );
}

export function act(
  match: RallyMatch,
  playerId: number,
  {
    turn,
    arrows,
    isTimeUp,
  }: { turn: number; arrows: RallyArrow[]; isTimeUp: boolean },
  random: () => number = Math.random,
): boolean {
  if (!isUp(match, "act", playerId, turn)) return false;
  const { state } = match;
  const mistake: RallyMistake | null = isTimeUp
    ? { kind: "timeUp", isTwin: false, step: null }
    : judgeRally(state.sentence, arrows);
  if (mistake) {
    endPoint(match, playerId, arrows, mistake);
  } else if (state.hits >= MAX_HITS) {
    endPoint(match, getOther(match, playerId).id, [], null);
  } else {
    startAttaching(match, playerId, random);
  }
  return true;
}

export function hit(
  match: RallyMatch,
  playerId: number,
  {
    turn,
    offer,
    order,
  }: { turn: number; offer: number | null; order: RallyChunkId[] },
): boolean {
  if (!isUp(match, "attach", playerId, turn)) return false;
  const { state } = match;
  const offers = state.offers ?? [];
  const piece = offer === null ? null : offers.at(offer);
  if (piece === undefined || (piece === null && offers.length > 0)) {
    return false;
  }
  const sentence = piece ? attachRally(state.sentence, piece) : state.sentence;
  if (!isRallyOrder(sentence, order)) return false;

  state.sentence = { ...sentence, order };
  state.hits += 1;
  state.turn += 1;
  state.phase = "act";
  state.activeId = getOther(match, playerId).id;
  state.offers = null;
  return true;
}

export function hitAnything(
  match: RallyMatch,
  random: () => number = Math.random,
) {
  const { sentence, offers, activeId, turn } = match.state;
  const offer = offers?.length ? pick([...offers.keys()], random) : null;
  const { order } =
    offer === null ? sentence : attachRally(sentence, offers![offer]);
  hit(match, activeId, { turn, offer, order });
}

export function getReady(
  { players, state }: RallyMatch,
  playerId: number,
  turn: number,
): boolean {
  if (state.phase !== "reveal" || state.turn !== turn) return false;
  if (!state.readyIds.includes(playerId)) state.readyIds.push(playerId);
  return state.readyIds.length === players.length;
}

export function getRallyResult({ players, state }: RallyMatch): number | null {
  const winner = players.find(
    ({ id, score }) =>
      score >= state.sides.find(({ playerId }) => playerId === id)!.goal,
  );
  return winner?.id ?? null;
}

export function startNextPoint(
  match: RallyMatch,
  starterId: number,
  random: () => number = Math.random,
) {
  const { state } = match;
  state.hits = 0;
  state.sentence = drawSentence(random);
  state.readyIds = [];
  const serverId =
    state.past.length % 2 === 0 ? starterId : getOther(match, starterId).id;
  startAttaching(match, serverId, random);
}

export function viewRally(
  state: RallyState,
  viewerId: number | null,
): RallyState {
  return state.activeId === viewerId ? state : { ...state, offers: null };
}
