import {
  addKanaMark,
  getKanaMark,
  type JlptLevel,
  splitKana,
  STONES_WRONG_POINTS,
} from "@ie307/contracts";
import type { Law, StonesWord } from "./stones-library.js";
import { getReward, isBlocked, type StonesMatch } from "./stones.js";

type Random = () => number;

const KNOWS_LAW: Record<JlptLevel, number> = {
  N5: 0.25,
  N4: 0.32,
  N3: 0.42,
  N2: 0.5,
  N1: 0.58,
};
const APPLIES_SEEN_LAW: Record<JlptLevel, number> = {
  N5: 0.92,
  N4: 0.94,
  N3: 0.96,
  N2: 0.97,
  N1: 0.98,
};
const READS_FINAL_WORD: Record<JlptLevel, number> = {
  N5: 0.4,
  N4: 0.5,
  N3: 0.62,
  N2: 0.74,
  N1: 0.86,
};
const PACE: Record<JlptLevel, number> = {
  N5: 1,
  N4: 0.94,
  N3: 0.86,
  N2: 0.78,
  N1: 0.7,
};
const MIN_GAIN: Record<JlptLevel, number> = {
  N5: -0.5,
  N4: -0.3,
  N3: -0.1,
  N2: 0.1,
  N1: 0.3,
};

const between = (min: number, max: number, random: Random) =>
  min + random() * (max - min);

const pick = <T>(items: readonly T[], random: Random): T =>
  items[Math.floor(random() * items.length)];

export const getTurnDelay = (level: JlptLevel, random: Random = Math.random) =>
  between(3_000, 7_000, random) * PACE[level];
export const getGuessDelay = (level: JlptLevel, random: Random = Math.random) =>
  between(5_000, 11_000, random) * PACE[level];
export const getReadyDelay = (random: Random = Math.random) =>
  between(3_500, 6_000, random);
export const getFinalDelay = (level: JlptLevel, random: Random = Math.random) =>
  between(10_000, 23_000, random) * PACE[level];

function getSeenLaws({ columns }: StonesMatch): Set<number> {
  return new Set(
    columns.flatMap(({ stones, isOpen, word }) => [
      ...stones
        .filter(({ isDown }) => isOpen || !isDown)
        .flatMap(({ laws }) => laws),
      ...(isOpen ? word.laws : []),
    ]),
  );
}

function hasCounterexample(law: number, seen: Set<number>, laws: Law[]) {
  const { part, viet } = laws[law];
  return [...seen].some(
    (other) =>
      other !== law && laws[other].part === part && laws[other].viet === viet,
  );
}

function getChances(
  word: StonesWord,
  seen: Set<number>,
  laws: Law[],
  level: JlptLevel,
) {
  return word.laws.map((law) => {
    const isSeen = seen.has(law);
    const isDoubtful = hasCounterexample(law, seen, laws);
    const known = KNOWS_LAW[level];
    const applied = APPLIES_SEEN_LAW[level];
    if (isSeen) {
      const chance = isDoubtful ? (known + applied) / 2 : applied;
      return { belief: chance, actual: chance };
    }
    return isDoubtful
      ? { belief: (known + applied) / 2, actual: known / 2 }
      : { belief: known, actual: known };
  });
}

const multiply = (values: number[]) =>
  values.reduce((product, value) => product * value, 1);

function applyMarks(slip: string, reading: string): string {
  const marks = splitKana(reading).map(getKanaMark);
  return splitKana(slip)
    .map((kana, index) => addKanaMark(kana, marks[index] ?? ""))
    .join("");
}

export function misread(
  word: StonesWord,
  isKnown: boolean[],
  random: Random = Math.random,
): string {
  const { readings, slips } = word;
  return readings
    .map((reading, index) =>
      isKnown[index]
        ? reading
        : applyMarks(pick(slips[index].slice(0, 3), random), reading),
    )
    .join("");
}

export function chooseStone(
  { columns }: StonesMatch,
  playerId: number,
  random: Random = Math.random,
): { column: number; stone: number } | null {
  const open = columns.flatMap((state, column) =>
    state.isOpen || state.stones.every(({ isDown }) => !isDown)
      ? []
      : [{ state, column }],
  );
  if (open.length === 0) return null;
  const free = open.filter(({ state }) => !isBlocked(state, playerId));
  const { state, column } = pick(free.length > 0 ? free : open, random);
  const down = state.stones.flatMap(({ isDown }, stone) =>
    isDown ? [stone] : [],
  );
  return { column, stone: pick(down, random) };
}

export function thinkOfReading(
  match: StonesMatch,
  playerId: number,
  level: JlptLevel,
  random: Random = Math.random,
): { column: number; reading: string } | null {
  const seen = getSeenLaws(match);
  const options = match.columns.flatMap((state, column) => {
    if (state.isOpen || isBlocked(state, playerId)) return [];
    const chances = getChances(state.word, seen, match.laws, level);
    const belief = multiply(chances.map((chance) => chance.belief));
    const gain = belief * getReward(state) - (1 - belief) * STONES_WRONG_POINTS;
    return [{ state, column, chances, gain }];
  });
  const best = options.sort((a, b) => b.gain - a.gain).at(0);
  if (!best || best.gain < MIN_GAIN[level]) return null;

  const { word } = best.state;
  const applies = best.chances.map(({ actual }) => random() < actual);
  const isKnown = [applies[0] && applies[1], applies[2] && applies[3]];
  return { column: best.column, reading: misread(word, isKnown, random) };
}

export function readFinalWord(
  word: StonesWord,
  level: JlptLevel,
  random: Random = Math.random,
): string {
  if (random() < READS_FINAL_WORD[level]) return word.readings.join("");
  const wrong = Math.floor(random() * word.readings.length);
  return misread(
    word,
    word.readings.map((_, index) => index !== wrong),
    random,
  );
}
