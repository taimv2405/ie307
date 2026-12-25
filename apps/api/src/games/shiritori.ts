import {
  type GamePlayer,
  getShiritoriEnd,
  getShiritoriStart,
  type JlptLevel,
  type ShiritoriMiss,
  type ShiritoriProblem,
  type ShiritoriState,
  toHiragana,
} from "@ie307/contracts";
import type { Noun, NounSource } from "./noun-dictionary.js";

/** Beginners get longer, so two different levels can still play each other. */
export const TURN_MS: Record<JlptLevel, number> = {
  N5: 45_000,
  N4: 40_000,
  N3: 35_000,
  N2: 30_000,
  N1: 25_000,
};
/** Enough for a long game, without letting two good players go on forever. */
export const MAX_WORDS = 60;

/** Many well-known words start with each of these. */
const START_KANA = Array.from(
  "あいうえおかきくけこさしすせそたちつてとなにのはひふまみもやゆよわ",
);

/** How often a simulated learner of this level cannot think of a word. */
const BLANK_CHANCE: Record<JlptLevel, number> = {
  N5: 0.24,
  N4: 0.2,
  N3: 0.15,
  N2: 0.11,
  N1: 0.08,
};
const EASY_WORD_LENGTH = 4;

export type ShiritoriMatch = {
  players: GamePlayer[];
  state: ShiritoriState;
};

type SayResult =
  | { problem: null; word: string }
  | { problem: ShiritoriProblem; word: string | null };

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

export function startShiritori(
  starterId: number,
  random: () => number = Math.random,
): ShiritoriState {
  return {
    turnId: starterId,
    nextKana: pick(START_KANA, random),
    words: [],
    lastMiss: null,
  };
}

function passTurn({ players, state }: ShiritoriMatch) {
  state.turnId = players.find(({ id }) => id !== state.turnId)!.id;
}

export function loseLife(
  match: ShiritoriMatch,
  reason: ShiritoriMiss,
  word: string | null = null,
  random: () => number = Math.random,
) {
  const { players, state } = match;
  const bothMissed =
    state.lastMiss !== null && state.lastMiss.playerId !== state.turnId;
  players.find(({ id }) => id === state.turnId)!.lives -= 1;
  state.lastMiss = { playerId: state.turnId, reason, word };
  if (bothMissed) {
    // Nobody knows a word with this kana, so it would only repeat.
    state.nextKana = pick(
      START_KANA.filter((kana) => kana !== state.nextKana),
      random,
    );
  }
  passTurn(match);
}

function isUsed({ words }: ShiritoriState, { reading }: Noun) {
  return words.some((used) => toHiragana(used.reading) === toHiragana(reading));
}

/** Takes the first candidate that fits, or tells what is wrong with the first. */
export function sayWord(
  match: ShiritoriMatch,
  playerId: number,
  candidates: string[],
  dictionary: Pick<NounSource, "find">,
): SayResult {
  const { players, state } = match;
  if (state.turnId !== playerId) {
    return { problem: "notYourTurn", word: null };
  }

  let firstProblem: SayResult | null = null;
  let losing: Noun | null = null;
  for (const candidate of candidates) {
    const nouns = dictionary.find(candidate);
    const fitting = nouns.filter(
      ({ reading }) => getShiritoriStart(reading) === state.nextKana,
    );
    const fresh = fitting.filter((noun) => !isUsed(state, noun));
    const noun = fresh.find(({ reading }) => getShiritoriEnd(reading) !== "ん");
    if (noun) {
      state.words.push({ playerId, ...noun });
      state.nextKana = getShiritoriEnd(noun.reading);
      state.lastMiss = null;
      players.find(({ id }) => id === playerId)!.score += 1;
      passTurn(match);
      return { problem: null, word: noun.word };
    }
    losing ??= fresh.at(0) ?? null;
    firstProblem ??= {
      word: candidate,
      problem:
        nouns.length === 0
          ? toHiragana(candidate).length < 2
            ? "tooShort"
            : "unknown"
          : fitting.length === 0
            ? "wrongStart"
            : "used",
    };
  }

  if (losing) {
    loseLife(match, "endsWithN", losing.word);
    return { problem: null, word: losing.word };
  }
  return firstProblem ?? { problem: "unknown", word: null };
}

/** The winner's id, "draw", or null while the game goes on. */
export function getShiritoriResult({
  players,
  state,
}: ShiritoriMatch): number | "draw" | null {
  const [first, second] = players;
  if (first.lives <= 0) return second.id;
  if (second.lives <= 0) return first.id;
  if (state.words.length < MAX_WORDS) return null;
  if (first.lives === second.lives) return "draw";
  return first.lives > second.lives ? first.id : second.id;
}

function getChoices(state: ShiritoriState, dictionary: NounSource) {
  return dictionary
    .getCommon(state.nextKana)
    .filter((noun) => !isUsed(state, noun));
}

/** What a simulated learner says, or null when nothing comes to mind. */
export function thinkOfWord(
  state: ShiritoriState,
  level: JlptLevel,
  dictionary: NounSource,
  random: () => number = Math.random,
): Noun | null {
  const choices = getChoices(state, dictionary);
  if (choices.length === 0 || random() < BLANK_CHANCE[level]) {
    return null;
  }
  const easy = choices.filter(
    ({ reading }) => reading.length <= EASY_WORD_LENGTH,
  );
  const prefersEasy = level === "N5" || level === "N4" || level === "N3";
  return pick(prefersEasy && easy.length > 0 ? easy : choices, random);
}

/** A word that would fit, with all but its first kana hidden. */
export function getHint(
  state: ShiritoriState,
  dictionary: NounSource,
  random: () => number = Math.random,
): { pattern: string; meaning: string } | null {
  const choices = getChoices(state, dictionary);
  if (choices.length === 0) return null;
  const easy = choices.filter(
    ({ reading }) => reading.length <= EASY_WORD_LENGTH,
  );
  const { reading, meaning } = pick(easy.length > 0 ? easy : choices, random);
  return { pattern: reading[0] + "◯".repeat(reading.length - 1), meaning };
}
