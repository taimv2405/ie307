import {
  type GamePlayer,
  getLeadMs,
  getSpeechMs,
  type JlptLevel,
  KARUTA_GUESS_MS,
  KARUTA_HOME_MS,
  type KarutaCall,
  type KarutaOutcome,
  type KarutaPhase,
  type KarutaReview,
  type KarutaState,
  type KarutaTouch,
  type KarutaTouchRequest,
} from "@ie307/contracts";
import { ConflictException, NotFoundException } from "@nestjs/common";
import { type KarutaRow, toKarutaPair } from "./karuta-library.js";
import {
  drawPack,
  fitsCall,
  mightFitCall,
  type KarutaRecord,
  type KarutaRecords,
  pick,
  pickWeighted,
  type Random,
  shuffle,
  toLevelIndex,
} from "./karuta-pack.js";

export const MAX_TURNS = 24;
export const EMPTY_CALL_SHARE = 0.32;
const REST_TURNS = 2;
const TRAP_WEIGHTS = [1, 6, 3, 3, 3];
export const LATEST_START_MS = 1_100;
const HANDICAPS = [0, 2, 3, 4, 4];
const LATE_HALF_TURN = 11;

const ANSWER_MS: Record<JlptLevel, number> = {
  N5: 6_000,
  N4: 5_500,
  N3: 5_000,
  N2: 4_500,
  N1: 4_000,
};

export type MatCard = {
  id: number;
  row: KarutaRow;
  ownerId: number;
  slot: number;
  takenById: number | null;
};

export type KarutaClip = {
  id: string;
  pairId: string;
  playerId: number;
  audio: Buffer;
  speechMs: number;
};

export type KarutaReading = {
  row: KarutaRow;
  cardId: number | null;
  isSituation: boolean;
  touches: KarutaTouch[];
  near: { playerId: number; cardId: number }[];
  unsureIds: number[];
};

export type PairLog = {
  row: KarutaRow;
  wasOnMat: boolean;
  reads: number;
  takenById: number | null;
  bestMs: Map<number, number>;
};

export type KarutaMatch = {
  players: GamePlayer[];
  rows: readonly KarutaRow[];
  records: ReadonlyMap<number, KarutaRecords>;
  random: Random;
  phase: KarutaPhase;
  half: 1 | 2;
  turn: number;
  cards: MatCard[];
  starts: Map<number, number>;
  studies: Map<number, KarutaRow[]>;
  clips: KarutaClip[];
  readyIds: Set<number>;
  situations: Set<string>;
  lastRead: Map<string, number>;
  lastEmptyTurn: number;
  reading: KarutaReading | null;
  outcome: KarutaOutcome | null;
  sending: { playerId: number; count: number } | null;
  arrivedIds: number[];
  log: Map<string, PairLog>;
};

const NOT_NOW = "This move is not possible now";

export function getHandicap(players: readonly GamePlayer[]): number {
  const [a, b] = players.map(({ level }) => toLevelIndex(level));
  return Math.sign(a - b) * HANDICAPS[Math.abs(a - b)];
}

export function startKaruta(
  players: GamePlayer[],
  rows: readonly KarutaRow[],
  records: ReadonlyMap<number, KarutaRecords>,
  random: Random = Math.random,
): KarutaMatch {
  const [first, second] = players;
  const level =
    toLevelIndex(first.level) <= toLevelIndex(second.level)
      ? first.level
      : second.level;
  const pack = drawPack(
    rows,
    level,
    players.map(({ id }) => records.get(id) ?? new Map()),
    random,
  );
  const ids = shuffle(
    pack.flat().map((_, index) => index),
    random,
  );
  const cards = pack.flatMap((side, index) =>
    side.map((row, at) => ({
      id: ids[index * side.length + at],
      row,
      ownerId: players[index].id,
      slot: 0,
      takenById: null,
    })),
  );

  const handicap = getHandicap(players);
  const [stronger, weaker] = handicap > 0 ? [first, second] : [second, first];
  shuffle(
    cards.filter(({ ownerId }) => ownerId === weaker.id),
    random,
  )
    .slice(0, Math.abs(handicap))
    .forEach((card) => {
      card.ownerId = stronger.id;
    });

  const match: KarutaMatch = {
    players,
    rows,
    records,
    random,
    phase: "study",
    half: 1,
    turn: 0,
    cards,
    starts: new Map(),
    studies: new Map(players.map(({ id }, index) => [id, pack[index]])),
    clips: [],
    readyIds: new Set(),
    situations: new Set(),
    lastRead: new Map(),
    lastEmptyTurn: 0,
    reading: null,
    outcome: null,
    sending: null,
    arrivedIds: [],
    log: new Map(
      cards.map(({ row }) => [
        row.id,
        { row, wasOnMat: true, reads: 0, takenById: null, bestMs: new Map() },
      ]),
    ),
  };
  layOut(match);
  countCards(match);
  for (const { id, score } of players) match.starts.set(id, score);
  return match;
}

const getOther = ({ players }: KarutaMatch, playerId: number) =>
  players.find(({ id }) => id !== playerId)!.id;

export const getMat = ({ cards }: KarutaMatch) =>
  cards.filter(({ takenById }) => takenById === null);

export const getSide = (match: KarutaMatch, playerId: number) =>
  getMat(match).filter(({ ownerId }) => ownerId === playerId);

function countCards(match: KarutaMatch) {
  for (const player of match.players) {
    player.score = getSide(match, player.id).length;
  }
}

function layOut(match: KarutaMatch) {
  for (const { id } of match.players) {
    shuffle(getSide(match, id), match.random).forEach((card, slot) => {
      card.slot = slot;
    });
  }
}

function moveCard(match: KarutaMatch, card: MatCard, ownerId: number) {
  const taken = new Set(getSide(match, ownerId).map(({ slot }) => slot));
  let slot = 0;
  while (taken.has(slot)) slot += 1;
  card.ownerId = ownerId;
  card.slot = slot;
}

export function markReady(match: KarutaMatch, playerId: number): boolean {
  if (!["study", "memorize", "shuffle"].includes(match.phase)) {
    throw new ConflictException(NOT_NOW);
  }
  match.readyIds.add(playerId);
  return match.readyIds.size === match.players.length;
}

export function getStudyRow(
  match: KarutaMatch,
  playerId: number,
  pairId: string,
): KarutaRow {
  const row = match.studies.get(playerId)?.find(({ id }) => id === pairId);
  if (!row) throw new NotFoundException("This is not one of your pairs");
  return row;
}

export function addClip(match: KarutaMatch, clip: KarutaClip) {
  if (match.phase !== "study" && match.phase !== "memorize") {
    throw new ConflictException(NOT_NOW);
  }
  getStudyRow(match, clip.playerId, clip.pairId);
  match.clips = [
    ...match.clips.filter(
      ({ pairId, playerId }) =>
        pairId !== clip.pairId || playerId !== clip.playerId,
    ),
    clip,
  ];
}

export function getClip(
  match: KarutaMatch,
  listenerId: number,
  clipId: string,
): KarutaClip {
  const clip = match.clips.find(
    ({ id, playerId }) => id === clipId && playerId !== listenerId,
  );
  if (!clip) throw new NotFoundException("There is no such recording");
  return clip;
}

export function openMat(match: KarutaMatch) {
  match.phase = "memorize";
  match.readyIds.clear();
}

export function calmDown(match: KarutaMatch) {
  match.phase = "calm";
  match.turn += 1;
  match.readyIds.clear();
  match.reading = null;
  match.outcome = null;
  match.sending = null;
}

function getEmptyCalls(match: KarutaMatch): KarutaRow[] {
  const mat = getMat(match).map(({ row }) => row);
  const nouns = new Set(mat.map(({ noun }) => noun));
  const families = new Set(mat.map(({ family }) => family));
  const levels = match.players.map(({ level }) => toLevelIndex(level));
  const highest = Math.min(...levels) + 1;
  return match.rows.filter((row) => {
    const isTaken = match.log.get(row.id)?.takenById != null;
    const isTrap = nouns.has(row.noun) || families.has(row.family);
    return (
      (isTaken || (isTrap && toLevelIndex(row.level) <= highest)) &&
      mat.every((card) => !fitsCall(row, card) && !mightFitCall(row, card)) &&
      !(match.half === 2 && match.situations.has(row.id)) &&
      (match.lastRead.get(row.id) ?? -Infinity) < match.turn - 4
    );
  });
}

export function drawReading(match: KarutaMatch): KarutaReading {
  const { random, turn, lastRead, half } = match;
  const mat = getMat(match);
  const mayBeEmpty = turn > 2 && turn - match.lastEmptyTurn > 1;
  const empty =
    mayBeEmpty && random() < EMPTY_CALL_SHARE ? getEmptyCalls(match) : [];

  let row: KarutaRow;
  let cardId: number | null = null;
  if (empty.length > 0) {
    row = pickWeighted(
      empty,
      ({ noun }) => TRAP_WEIGHTS[mat.filter((c) => c.row.noun === noun).length],
      random,
    );
  } else {
    const rested = mat.filter(
      (card) => (lastRead.get(card.row.id) ?? -Infinity) < turn - REST_TURNS,
    );
    const choices = rested.length > 0 ? rested : mat;
    const unheard = choices.filter(
      (card) => !match.situations.has(card.row.id),
    );
    const card = pickWeighted(
      half === 2 && unheard.length > 0 ? unheard : choices,
      ({ row: { id } }) => (lastRead.has(id) ? 0.6 : 1),
      random,
    );
    row = card.row;
    cardId = card.id;
  }

  const isSituation = half === 2 && !match.situations.has(row.id);
  if (isSituation) match.situations.add(row.id);
  lastRead.set(row.id, turn);
  const log = match.log.get(row.id) ?? {
    row,
    wasOnMat: false,
    reads: 0,
    takenById: null,
    bestMs: new Map<number, number>(),
  };
  log.reads += 1;
  match.log.set(row.id, log);
  if (cardId === null) match.lastEmptyTurn = turn;
  match.reading = {
    row,
    cardId,
    isSituation,
    touches: [],
    near: [],
    unsureIds: [],
  };
  match.arrivedIds = [];
  match.phase = "listen";
  return match.reading;
}

function splitSituation({
  situation,
  situationReading,
  noun,
  nounReading,
  particle,
}: KarutaRow) {
  const reading = situationReading.replace(/\s/g, "");
  return {
    text: situation.slice(0, -(noun + particle).length),
    reading: reading.slice(0, -(nounReading + particle).length),
  };
}

export function getCall(match: KarutaMatch, listenerId: number): KarutaCall {
  const { row, isSituation } = getReading(match);
  const lead = isSituation ? splitSituation(row) : null;
  const clip = match.clips.find(
    ({ pairId, playerId }) => pairId === row.id && playerId !== listenerId,
  );
  return {
    lead: lead?.text ? lead : null,
    text: row.noun + row.particle,
    reading: row.nounReading + row.particle,
    particle: row.particle,
    clipId: clip?.id ?? null,
  };
}

function getReading({ reading }: KarutaMatch): KarutaReading {
  if (!reading) throw new ConflictException(NOT_NOW);
  return reading;
}

export function getCallMs(match: KarutaMatch): number {
  const call = getCall(match, 0);
  return getLeadMs(call) + getSpeechMs(call.reading);
}

function getParticleMs(match: KarutaMatch): number {
  const { nounReading } = getReading(match).row;
  return getLeadMs(getCall(match, 0)) + getSpeechMs(nounReading);
}

export function getListenMs(match: KarutaMatch): number {
  const answers = match.players.map(({ level }) => ANSWER_MS[level]);
  return getCallMs(match) + Math.max(...answers);
}

function getVoiceDelay(
  match: KarutaMatch,
  playerId: number,
  voice: KarutaTouchRequest["voice"],
): number {
  if (voice !== "clip") return 0;
  const { row } = getReading(match);
  const clip = match.clips.find(
    (other) => other.pairId === row.id && other.playerId !== playerId,
  );
  return clip ? clip.speechMs - getSpeechMs(row.nounReading + row.particle) : 0;
}

export function touchCard(
  match: KarutaMatch,
  playerId: number,
  { turn, cardId, reactionMs, voice }: KarutaTouchRequest,
  sinceCallMs: number,
) {
  const reading = getReading(match);
  if (
    match.phase !== "listen" ||
    match.turn !== turn ||
    reading.touches.some((touch) => touch.playerId === playerId) ||
    (cardId !== null && !getMat(match).some(({ id }) => id === cardId))
  ) {
    throw new ConflictException(NOT_NOW);
  }
  if (cardId === null) {
    reading.touches.push({
      playerId,
      cardId,
      timeMs: null,
      isRight: false,
      isEarly: false,
    });
    return;
  }
  const { row } = getMat(match).find(({ id }) => id === cardId)!;
  if (mightFitCall(reading.row, row)) {
    reading.near.push({ playerId, cardId });
    return;
  }
  const isEarly = reactionMs < KARUTA_GUESS_MS;
  const heardMs = Math.max(reactionMs, sinceCallMs - LATEST_START_MS);
  const measuredMs = heardMs - getVoiceDelay(match, playerId, voice);
  const timeMs = Math.max(getParticleMs(match), measuredMs);
  if (heardMs !== reactionMs || timeMs !== measuredMs) {
    reading.unsureIds.push(playerId);
  }
  reading.touches.push({
    playerId,
    cardId,
    timeMs: Math.round(isEarly ? reactionMs : timeMs),
    isRight: !isEarly && cardId === reading.cardId,
    isEarly,
  });
}

export function getLatestAnswerMs(match: KarutaMatch): number {
  const { touches } = getReading(match);
  const { playerId, timeMs } = touches.find(({ isRight }) => isRight)!;
  const otherId = getOther(match, playerId);
  return (
    timeMs! +
    KARUTA_HOME_MS +
    Math.max(0, getVoiceDelay(match, otherId, "clip")) +
    LATEST_START_MS
  );
}

export function isEveryoneDone(match: KarutaMatch): boolean {
  return getReading(match).touches.length === match.players.length;
}

export function hasRightTouch(match: KarutaMatch): boolean {
  return getReading(match).touches.some(({ isRight }) => isRight);
}

export function judgeReading(match: KarutaMatch): KarutaOutcome {
  const { row, cardId, isSituation, touches, unsureIds } = getReading(match);
  const card = match.cards.find(({ id }) => id === cardId);
  const right = touches
    .filter(({ isRight }) => isRight)
    .sort((a, b) => a.timeMs! - b.timeMs!);
  const gap = right.length === 2 ? right[1].timeMs! - right[0].timeMs! : null;
  const isClose = gap !== null && gap <= KARUTA_HOME_MS;
  const winner = isClose
    ? right.find(({ playerId }) => playerId === card!.ownerId)!
    : right.at(0);
  const wonAtHome = isClose && winner !== right[0];
  const faults = touches.filter(
    (touch) =>
      touch.cardId !== null &&
      !touch.isRight &&
      (!winner || touch.isEarly || touch.timeMs! < winner.timeMs!),
  );

  const log = match.log.get(row.id)!;
  if (!isSituation) {
    for (const { playerId, timeMs } of right) {
      if (unsureIds.includes(playerId)) continue;
      const best = log.bestMs.get(playerId) ?? Infinity;
      log.bestMs.set(playerId, Math.min(best, timeMs!));
    }
  }

  const sends = new Map(match.players.map(({ id }) => [id, 0]));
  const addSend = (playerId: number) =>
    sends.set(playerId, sends.get(playerId)! + 1);
  if (winner && card) {
    log.takenById = winner.playerId;
    card.takenById = winner.playerId;
    if (card.ownerId !== winner.playerId) addSend(winner.playerId);
  }
  if (faults.length === 1) addSend(getOther(match, faults[0].playerId));
  const [senderId, wanted] = [...sends].sort((a, b) => b[1] - a[1])[0];
  const count = Math.min(wanted, getSide(match, senderId).length);
  match.sending = count > 0 ? { playerId: senderId, count } : null;

  countCards(match);
  match.phase = "result";
  match.outcome = {
    pair: toKarutaPair(row),
    cardId,
    situation: isSituation
      ? {
          text: row.situation + row.ending,
          reading: row.situationReading.replace(/\s/g, "") + row.endingReading,
          vi: row.situationVi,
          en: row.situationEn,
        }
      : null,
    touches,
    takenById: winner?.playerId ?? null,
    aheadMs: gap,
    wonAtHome,
    faultIds: faults.map(({ playerId }) => playerId),
  };
  return match.outcome;
}

export function openSending(match: KarutaMatch) {
  match.phase = "send";
}

export function sendCard(
  match: KarutaMatch,
  playerId: number,
  { turn, cardId }: { turn: number; cardId: number },
) {
  const { sending } = match;
  const card = getSide(match, playerId).find(({ id }) => id === cardId);
  if (
    match.phase !== "send" ||
    match.turn !== turn ||
    sending?.playerId !== playerId ||
    !card
  ) {
    throw new ConflictException(NOT_NOW);
  }
  moveCard(match, card, getOther(match, playerId));
  match.arrivedIds.push(cardId);
  match.sending = sending.count > 1 ? { ...sending, count: 1 } : null;
  countCards(match);
}

export function sendAnyCards(match: KarutaMatch) {
  while (match.sending) {
    const { playerId } = match.sending;
    const card = pick(getSide(match, playerId), match.random);
    sendCard(match, playerId, { turn: match.turn, cardId: card.id });
  }
}

export function isHalfway({ half, players, starts, turn }: KarutaMatch) {
  return (
    half === 1 &&
    (turn >= LATE_HALF_TURN ||
      players.some(({ id, score }) => score <= Math.ceil(starts.get(id)! / 2)))
  );
}

export function shuffleMat(match: KarutaMatch) {
  match.half = 2;
  match.phase = "shuffle";
  match.readyIds.clear();
  match.outcome = null;
  match.arrivedIds = [];
  layOut(match);
}

export function getKarutaResult({
  players,
  turn,
}: Pick<KarutaMatch, "players" | "turn">): number | "draw" | null {
  const empty = players.find(({ score }) => score === 0);
  if (empty) return empty.id;
  if (turn < MAX_TURNS) return null;
  const [a, b] = players;
  if (a.score === b.score) return "draw";
  return a.score < b.score ? a.id : b.id;
}

const isBetter = (time: number, best: number | null | undefined) =>
  best == null || time < best;

function getReview(match: KarutaMatch, viewerId: number): KarutaReview[] {
  const known = match.records.get(viewerId);
  const getOrder = ({ reads, takenById }: PairLog) =>
    reads === 0 ? 2 : takenById === viewerId ? 1 : 0;
  const pairs = [...match.log.values()].sort(
    (a, b) => getOrder(a) - getOrder(b),
  );
  return pairs.map(({ row, wasOnMat, takenById, bestMs }) => {
    const myMs = bestMs.get(viewerId) ?? null;
    const before = known?.get(row.id)?.bestMs ?? null;
    return {
      ...toKarutaPair(row),
      takenById,
      wasOnMat,
      myMs,
      bestMs: myMs !== null && isBetter(myMs, before) ? myMs : before,
      isRecord: myMs !== null && before !== null && myMs < before,
      isNew: !known?.has(row.id),
    };
  });
}

export function getRecordChanges(
  match: KarutaMatch,
  playerId: number,
): (KarutaRecord & { pairId: string })[] {
  return [...match.log.values()]
    .filter(({ reads }) => reads > 0)
    .map(({ row, reads, takenById, bestMs }) => ({
      pairId: row.id,
      reads,
      takes: takenById === playerId ? 1 : 0,
      bestMs: bestMs.get(playerId) ?? null,
    }));
}

export function toKarutaView(
  match: KarutaMatch,
  viewerId: number,
  isFinished: boolean,
): KarutaState {
  const { phase, turn, half, players, readyIds, reading } = match;
  const theirs = match.clips.filter(({ playerId }) => playerId !== viewerId);
  const myTouch = reading?.touches.find(
    ({ playerId }) => playerId === viewerId,
  );
  const mat = getMat(match);
  return {
    phase,
    half,
    turn,
    turnsLeft: MAX_TURNS - turn,
    cards:
      phase === "study"
        ? []
        : mat.map(({ id, row, ownerId, slot }) => ({
            id,
            verb: row.verb,
            verbReading: row.verbReading,
            ownerId,
            slot,
          })),
    sides: players.map(({ id }) => ({
      playerId: id,
      start: match.starts.get(id)!,
      isReady: readyIds.has(id),
      clips: match.clips.filter(({ playerId }) => playerId === id).length,
    })),
    study:
      phase === "study"
        ? match.studies.get(viewerId)!.map((row) => ({
            ...toKarutaPair(row),
            isRecorded: match.clips.some(
              ({ pairId, playerId }) =>
                pairId === row.id && playerId === viewerId,
            ),
          }))
        : null,
    open:
      phase === "memorize" || phase === "shuffle"
        ? mat.map(({ id, row }) => ({ ...toKarutaPair(row), cardId: id }))
        : null,
    clipIds: isFinished ? [] : theirs.map(({ id }) => id),
    call: phase === "listen" ? getCall(match, viewerId) : null,
    myTouch: phase === "listen" && myTouch ? { cardId: myTouch.cardId } : null,
    nearIds:
      phase === "listen"
        ? reading!.near
            .filter(({ playerId }) => playerId === viewerId)
            .map(({ cardId }) => cardId)
        : [],
    outcome: match.outcome,
    sending: phase === "send" || phase === "result" ? match.sending : null,
    arrivedIds: match.arrivedIds,
    review: isFinished ? getReview(match, viewerId) : null,
  };
}
