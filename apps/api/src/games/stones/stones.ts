import {
  type GamePlayer,
  getKanaMark,
  type JlptLevel,
  removeKanaMark,
  splitKana,
  STONES_FINAL_POINTS,
  STONES_FINAL_WORDS,
  STONES_MAX_ANSWERS,
  STONES_TILES,
  STONES_WRONG_POINTS,
  type StonesAnswer,
  type StonesColumn,
  type StonesFalseLaw,
  type StonesLaw,
  type StonesMove,
  type StonesPuzzle,
  type StonesReviewWord,
  type StonesState,
  toHiragana,
} from "@ie307/contracts";
import { ConflictException } from "@nestjs/common";
import type { NounSource } from "../noun-dictionary.js";
import type {
  Law,
  StoneKanji,
  StonesData,
  StonesPack,
  StonesWord,
} from "./stones-library.js";

export const TURN_MS: Record<JlptLevel, number> = {
  N5: 60_000,
  N4: 55_000,
  N3: 50_000,
  N2: 45_000,
  N1: 40_000,
};
export const REVEAL_MS = 20_000;
export const FINAL_MS = 75_000;
export const CLOSING_MS = 4_000;

const LAST_TURNS = 2;
const NOISE = /[\s。、．，.,!?！？「」・]/g;
const KANA_ONLY = /^[ぁ-ゖー]+$/;
const UNREADABLE = "？";

type Random = () => number;
type Find = NounSource["find"];

export type PuzzleWord = StonesWord & { tiles: string[] };

export type ColumnState = {
  word: PuzzleWord;
  stones: (StoneKanji & { isDown: boolean })[];
  lawStones: number[];
  falseStone: number;
  blocked: { playerId: number; turn: number }[];
  isOpen: boolean;
  openedById: number | null;
  points: number;
};

export type FinalWordState = {
  word: PuzzleWord;
  given: string | null;
  isRight: boolean;
};

export type StonesMatch = {
  players: GamePlayer[];
  laws: Law[];
  phase: StonesState["phase"];
  turn: number;
  turnId: number;
  hasTurned: boolean;
  lastTurnsLeft: number | null;
  columns: ColumnState[];
  lastMove: StonesMove | null;
  revealed: number[];
  readyIds: number[];
  finals: Map<number, FinalWordState[]>;
};

export function shuffle<T>(items: readonly T[], random: Random): T[] {
  return items
    .map((item) => ({ item, order: random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
}

function layTiles(word: StonesWord, random: Random): string[] {
  const needed = word.readings.flatMap((reading) =>
    splitKana(removeKanaMark(reading)),
  );
  const missing = STONES_TILES - needed.length;
  return shuffle([...needed, ...word.wrongTiles.slice(0, missing)], random);
}

function drawFinals(
  { words }: StonesData,
  { finals }: StonesPack,
  random: Random,
): StonesWord[] {
  const count = STONES_FINAL_WORDS * 2;
  const chosen: StonesWord[] = [];
  const shuffled = shuffle(finals, random).map((index) => words[index]);
  const used = new Set<string>();
  for (const word of shuffled) {
    if (Array.from(word.word).some((kanji) => used.has(kanji))) continue;
    for (const kanji of word.word) used.add(kanji);
    chosen.push(word);
  }
  const rest = shuffled.filter((word) => !chosen.includes(word));
  return [...chosen, ...rest].slice(0, count);
}

export function startStones(
  players: GamePlayer[],
  starterId: number,
  data: StonesData,
  pack: StonesPack,
  random: Random = Math.random,
): StonesMatch {
  const toPuzzle = (word: StonesWord) => ({
    ...word,
    tiles: layTiles(word, random),
  });
  const columns = shuffle([0, 1, 2], random).map((column): ColumnState => {
    const order = shuffle([0, 1, 2, 3, 4], random);
    const stones = pack.stones[column];
    return {
      word: toPuzzle(data.words[pack.locks[column]]),
      stones: order.map((index) => ({
        ...data.stones[stones[index]],
        isDown: true,
      })),
      lawStones: [0, 1, 2, 3].map((index) => order.indexOf(index)),
      falseStone: order.indexOf(4),
      blocked: [],
      isOpen: false,
      openedById: null,
      points: 0,
    };
  });
  const finals = drawFinals(data, pack, random);
  return {
    players,
    laws: data.laws,
    phase: "dig",
    turn: 1,
    turnId: starterId,
    hasTurned: false,
    lastTurnsLeft: null,
    columns,
    lastMove: null,
    revealed: [],
    readyIds: [],
    finals: new Map(
      players.map(({ id }, side) => [
        id,
        finals
          .filter((_, index) => index % 2 === side)
          .map((word) => ({
            word: toPuzzle(word),
            given: null,
            isRight: false,
          })),
      ]),
    ),
  };
}

const LONG_VOWELS: [string, RegExp][] = [
  ["あ", /[あかがさざただなはばぱまやらわゃ]$/],
  ["い", /[いきぎしじちぢにひびぴみりえけげせぜてでねへべぺめれ]$/],
  ["う", /[うくぐすずつづぬふぶぷむゆるゅおこごそぞとどのほぼぽもよろょ]$/],
];

export function toReading(text: string): string {
  return toHiragana(text.replace(NOISE, "")).replace(
    /ー/g,
    (_mark, at: number, whole: string) =>
      LONG_VOWELS.find(([, ends]) => ends.test(whole.slice(0, at)))?.[0] ??
      "ー",
  );
}

export function readHeard(
  candidates: string[],
  find: Find,
  words: readonly StonesWord[],
): string[] {
  const readings = candidates.map((candidate) => {
    const reading = toReading(candidate);
    if (KANA_ONLY.test(reading)) return [reading];
    const clean = candidate.replace(NOISE, "");
    return [
      ...find(clean).map((noun) => toReading(noun.reading)),
      ...words
        .filter(({ word }) => word === clean)
        .map((word) => word.readings.join("")),
    ];
  });
  const first = readings.flatMap((group) => group.slice(0, 1));
  const others = readings.flatMap((group) => group.slice(1));
  return [...new Set([...first, ...others])].slice(0, STONES_MAX_ANSWERS);
}

function judge({ word, readings }: StonesWord, answers: string[], find: Find) {
  const reading = readings.join("");
  const isRight = answers.some((answer) => {
    const clean = answer.replace(NOISE, "");
    return (
      clean === word ||
      toReading(answer) === reading ||
      find(clean).some((noun) => toReading(noun.reading) === reading)
    );
  });
  const given = answers
    .flatMap((answer) => [
      toReading(answer),
      ...find(answer).map((noun) => toReading(noun.reading)),
    ])
    .find((answer) => KANA_ONLY.test(answer));
  return { isRight, given: isRight ? reading : (given ?? UNREADABLE) };
}

export function getClosed({ columns }: StonesMatch): ColumnState[] {
  return columns.filter(({ isOpen }) => !isOpen);
}

const countDown = ({ stones }: ColumnState) =>
  stones.filter(({ isDown }) => isDown).length;

export const hasStonesLeft = (match: StonesMatch) =>
  getClosed(match).some((column) => countDown(column) > 0);

export const isBlocked = ({ blocked }: ColumnState, playerId: number) =>
  blocked.some((block) => block.playerId === playerId);

export const getReward = (column: ColumnState) => 1 + countDown(column);

const getOther = ({ players }: StonesMatch, playerId: number) =>
  players.find(({ id }) => id !== playerId)!;

function assertTurn(match: StonesMatch, playerId: number, turn: number) {
  if (
    match.phase !== "dig" ||
    match.turnId !== playerId ||
    match.turn !== turn
  ) {
    throw new ConflictException("It is not your turn");
  }
}

function assertHasDug(match: StonesMatch) {
  if (!match.hasTurned && hasStonesLeft(match)) {
    throw new ConflictException("A stone has to be turned first");
  }
}

function openByItself(match: StonesMatch) {
  match.columns.forEach((column, index) => {
    if (column.isOpen) return;
    column.isOpen = true;
    match.revealed.push(index);
  });
}

function endTurn(match: StonesMatch) {
  if (match.lastTurnsLeft !== null) match.lastTurnsLeft -= 1;
  else if (getClosed(match).length > 0 && !hasStonesLeft(match)) {
    match.lastTurnsLeft = LAST_TURNS;
  }

  let isSkipped: boolean;
  do {
    match.turn += 1;
    match.turnId = getOther(match, match.turnId).id;
    match.hasTurned = false;
    for (const column of match.columns) {
      column.blocked = column.blocked.filter(({ turn }) => turn >= match.turn);
    }
    if (match.lastTurnsLeft === 0) openByItself(match);
    const closed = getClosed(match);
    isSkipped =
      match.lastTurnsLeft !== null &&
      closed.length > 0 &&
      closed.every((column) => isBlocked(column, match.turnId));
    if (isSkipped) match.lastTurnsLeft! -= 1;
  } while (isSkipped);

  match.readyIds = [];
  if (match.revealed.length > 0) match.phase = "reveal";
}

function rememberTurned(
  match: StonesMatch,
  column: number,
  stone: number,
  timedOut: boolean,
) {
  match.columns[column].stones[stone].isDown = false;
  match.hasTurned = true;
  match.lastMove = {
    playerId: match.turnId,
    turned: { column, stone },
    guess: null,
    timedOut,
  };
}

export function turnStone(
  match: StonesMatch,
  playerId: number,
  { turn, column, stone }: { turn: number; column: number; stone: number },
) {
  assertTurn(match, playerId, turn);
  if (match.hasTurned) {
    throw new ConflictException("Only one stone can be turned");
  }
  const target = match.columns[column];
  if (target.isOpen || !target.stones[stone].isDown) {
    throw new ConflictException("This stone cannot be turned");
  }
  rememberTurned(match, column, stone, false);
}

export function openColumn(
  match: StonesMatch,
  playerId: number,
  {
    turn,
    column,
    answers,
  }: { turn: number; column: number; answers: string[] },
  find: Find,
) {
  assertTurn(match, playerId, turn);
  assertHasDug(match);
  const target = match.columns[column];
  if (target.isOpen || isBlocked(target, playerId)) {
    throw new ConflictException("This column is closed for you");
  }
  const { isRight, given } = judge(target.word, answers, find);
  const points = isRight ? getReward(target) : STONES_WRONG_POINTS;
  const winner = isRight
    ? match.players.find(({ id }) => id === playerId)!
    : getOther(match, playerId);
  winner.score += points;
  match.lastMove = {
    playerId,
    turned: match.hasTurned ? match.lastMove!.turned : null,
    guess: { column, reading: given, isRight, points },
    timedOut: false,
  };
  if (isRight) {
    target.isOpen = true;
    target.openedById = playerId;
    target.points = points;
    match.revealed = [column];
  } else {
    target.blocked.push({ playerId, turn: match.turn + LAST_TURNS });
  }
  endTurn(match);
}

export function passTurn(match: StonesMatch, playerId: number, turn: number) {
  assertTurn(match, playerId, turn);
  assertHasDug(match);
  if (!match.hasTurned) {
    match.lastMove = { playerId, turned: null, guess: null, timedOut: false };
  }
  endTurn(match);
}

export function timeOutTurn(match: StonesMatch, random: Random = Math.random) {
  if (!match.hasTurned) {
    const down = match.columns.flatMap(({ isOpen, stones }, column) =>
      isOpen
        ? []
        : stones.flatMap(({ isDown }, stone) =>
            isDown ? [{ column, stone }] : [],
          ),
    );
    if (down.length > 0) {
      const { column, stone } = down[Math.floor(random() * down.length)];
      rememberTurned(match, column, stone, true);
    } else {
      match.lastMove = {
        playerId: match.turnId,
        turned: null,
        guess: null,
        timedOut: true,
      };
    }
  } else {
    match.lastMove!.timedOut = true;
  }
  endTurn(match);
}

export function markReady(
  match: StonesMatch,
  playerId: number,
  turn: number,
): boolean {
  if (match.phase !== "reveal" || match.turn !== turn) {
    throw new ConflictException("There is nothing to continue");
  }
  if (!match.readyIds.includes(playerId)) match.readyIds.push(playerId);
  return match.readyIds.length === match.players.length;
}

export function continueStones(match: StonesMatch) {
  match.revealed = [];
  match.readyIds = [];
  match.phase = getClosed(match).length > 0 ? "dig" : "final";
}

export function answerFinalWord(
  match: StonesMatch,
  playerId: number,
  { index, answers }: { index: number; answers: string[] },
  find: Find,
) {
  const target = match.finals.get(playerId)?.[index];
  if (match.phase !== "final" || !target) {
    throw new ConflictException("The final round is not open");
  }
  if (target.given !== null) {
    throw new ConflictException("This word has been answered");
  }
  Object.assign(target, judge(target.word, answers, find));
  if (target.isRight) {
    match.players.find(({ id }) => id === playerId)!.score +=
      STONES_FINAL_POINTS;
  }
}

export const isFinalDone = ({ finals }: StonesMatch) =>
  [...finals.values()].flat().every(({ given }) => given !== null);

export function getStonesResult({
  players: [first, second],
}: Pick<StonesMatch, "players">): number | "draw" {
  if (first.score === second.score) return "draw";
  return first.score > second.score ? first.id : second.id;
}

const STARTS: [string, string][] = [
  ["k", "かきくけこ"],
  ["g", "がぎぐげご"],
  ["sh", "し"],
  ["s", "さすせそ"],
  ["j", "じぢ"],
  ["z", "ざずづぜぞ"],
  ["ch", "ち"],
  ["ts", "つ"],
  ["t", "たてと"],
  ["d", "だでど"],
  ["n", "なにぬねの"],
  ["f", "ふ"],
  ["h", "はひへほ"],
  ["b", "ばびぶべぼ"],
  ["p", "ぱぴぷぺぽ"],
  ["m", "まみむめも"],
  ["y", "やゆよ"],
  ["r", "らりるれろ"],
  ["w", "わ"],
];

const SOUND_ROWS: Record<string, string> = {
  k: "k, g",
  s: "s, sh, z, j",
  t: "t, ch, d",
  h: "h, b",
};

export const getStartSound = (reading: string) =>
  STARTS.find(([, kana]) => kana.includes(reading[0]))?.[0] ?? "";

const toPuzzleView = ({ word, syllables, readings, tiles }: PuzzleWord) =>
  ({
    word,
    syllables,
    slots: readings.map((reading) => splitKana(reading).map(getKanaMark)),
    tiles,
  }) satisfies StonesPuzzle;

const toAnswerView = ({
  readings,
  vi,
  en,
  note,
}: StonesWord): StonesAnswer => ({
  readings,
  vi,
  en,
  falseFriend: note,
});

function explain(
  { word, stones, lawStones, falseStone }: ColumnState,
  laws: Law[],
): { laws: StonesLaw[]; falseLaw: StonesFalseLaw } {
  const toRow = ({ part, sound }: Law) =>
    part === "initial" ? (SOUND_ROWS[sound] ?? sound) : sound;
  const broken = word.laws.findIndex((index) =>
    stones[falseStone].laws.some(
      (other) =>
        other !== index &&
        laws[other].part === laws[index].part &&
        laws[other].viet === laws[index].viet,
    ),
  );
  const law = laws[word.laws[broken]];
  const actual =
    laws[
      stones[falseStone].laws.find((index) => laws[index].part === law.part)!
    ];
  return {
    laws: word.laws.map((index, at) => ({
      ...laws[index],
      stone: lawStones[at],
      sound: toRow(laws[index]),
    })),
    falseLaw: {
      ...law,
      stone: falseStone,
      sound:
        law.part === "initial"
          ? getStartSound(stones[falseStone].reading)
          : actual.sound,
      expected: toRow(law),
    },
  };
}

function toColumnView(column: ColumnState, laws: Law[]): StonesColumn {
  const { word, stones, blocked, isOpen, openedById, points } = column;
  return {
    ...toPuzzleView(word),
    stones: stones.map(({ kanji, syllable, reading, isDown }) => ({
      kanji,
      syllable,
      reading: isDown && !isOpen ? null : reading,
    })),
    blockedIds: blocked.map(({ playerId }) => playerId),
    opened: isOpen
      ? {
          ...toAnswerView(word),
          ...explain(column, laws),
          byId: openedById,
          points,
        }
      : null,
  };
}

function toReview(match: StonesMatch): StonesState["review"] {
  const toWord = (
    word: StonesWord,
    playerId: number | null,
    isRight: boolean,
  ): StonesReviewWord => ({
    ...toAnswerView(word),
    word: word.word,
    syllables: word.syllables,
    playerId,
    isRight,
  });
  const hadFinal = match.phase === "final" || match.phase === "closing";
  return {
    columns: match.columns.map(({ word, openedById }) =>
      toWord(word, openedById, openedById !== null),
    ),
    finals: hadFinal
      ? [...match.finals].flatMap(([playerId, words]) =>
          words.map(({ word, isRight }) => toWord(word, playerId, isRight)),
        )
      : [],
  };
}

export function toStonesView(
  match: StonesMatch,
  viewerId: number,
  isFinished: boolean,
): StonesState {
  const { phase, laws, finals } = match;
  const isFinal = phase === "final" || phase === "closing";
  const partner = getOther(match, viewerId);
  return {
    phase,
    turn: match.turn,
    turnId: isFinal ? null : match.turnId,
    hasTurned: match.hasTurned,
    lastTurnsLeft: match.lastTurnsLeft,
    columns: match.columns.map((column) => toColumnView(column, laws)),
    lastMove: match.lastMove && { ...match.lastMove },
    revealed: [...match.revealed],
    readyIds: [...match.readyIds],
    finalWords: isFinal
      ? finals.get(viewerId)!.map(({ word, given, isRight }) => ({
          ...toPuzzleView(word),
          result:
            given !== null || phase === "closing"
              ? { ...toAnswerView(word), given, isRight }
              : null,
        }))
      : [],
    partnerAnswered: isFinal
      ? finals.get(partner.id)!.filter(({ given }) => given !== null).length
      : 0,
    review: isFinished ? toReview(match) : null,
  };
}
