import {
  JLPT_LEVELS,
  type JlptLevel,
  KARUTA_CARDS,
  KARUTA_PAIRS_EACH,
} from "@ie307/contracts";
import type { KarutaRow } from "./karuta-library.js";

export type KarutaRecord = {
  reads: number;
  takes: number;
  bestMs: number | null;
};
export type KarutaRecords = ReadonlyMap<string, KarutaRecord>;
export type Random = () => number;

const LEVEL_WEIGHTS: Record<string, number> = {
  "1": 0.8,
  "0": 1,
  "-1": 0.5,
  "-2": 0.2,
  "-3": 0.08,
  "-4": 0.04,
};
const FAMILY_CARDS = 3;
const CARDS_FROM_FAMILIES = 14;
const ATTEMPTS = 8;
const MISSED_WEIGHT = 1.5;
const TAKEN_WEIGHT = 0.4;

export const toLevelIndex = (level: JlptLevel) => JLPT_LEVELS.indexOf(level);

export function fitsCall(call: KarutaRow, card: KarutaRow): boolean {
  return (
    call.id === card.id ||
    call.verb === card.verb ||
    call.verbReading === card.verbReading ||
    call.alsoFits.includes(card.id)
  );
}

export function canShareMat(row: KarutaRow, others: readonly KarutaRow[]) {
  return others.every(
    (other) => !fitsCall(row, other) && !fitsCall(other, row),
  );
}

export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const mixed = [...items];
  for (let index = mixed.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [mixed[index], mixed[other]] = [mixed[other], mixed[index]];
  }
  return mixed;
}

export function pick<T>(items: readonly T[], random: Random): T {
  return items[Math.floor(random() * items.length)];
}

export function pickWeighted<T>(
  items: readonly T[],
  getWeight: (item: T) => number,
  random: Random,
): T {
  const total = items.reduce((sum, item) => sum + getWeight(item), 0);
  let left = random() * total;
  return (
    items.find((item) => {
      left -= getWeight(item);
      return left < 0;
    }) ?? items.at(-1)!
  );
}

function getNewness(record: KarutaRecord | undefined): number {
  if (!record) return 1;
  if (record.takes === 0) return MISSED_WEIGHT;
  return TAKEN_WEIGHT ** Math.min(record.takes, 4);
}

function getWeight(
  row: KarutaRow,
  level: number,
  records: readonly KarutaRecords[],
): number {
  const step = Math.max(-4, toLevelIndex(row.level) - level);
  const levelWeight = LEVEL_WEIGHTS[step] ?? 0;
  const newness = records.map((known) => getNewness(known.get(row.id)));
  const average =
    newness.length === 0
      ? 1
      : newness.reduce((sum, one) => sum + one, 0) / newness.length;
  return levelWeight * average;
}

function orderByWeight<T>(
  items: readonly T[],
  weigh: (item: T) => number,
  random: Random,
): T[] {
  return items
    .map((item) => ({
      item,
      key: random() ** (1 / Math.max(weigh(item), 1e-6)),
    }))
    .sort((a, b) => b.key - a.key)
    .map(({ item }) => item);
}

function drawMat(
  rows: readonly KarutaRow[],
  weigh: (row: KarutaRow) => number,
  cardsFromFamilies: number,
  random: Random,
): KarutaRow[][] | null {
  const known = rows.filter((row) => weigh(row) > 0);
  const families = new Map<string, KarutaRow[]>();
  for (const row of known) {
    families.set(row.family, [...(families.get(row.family) ?? []), row]);
  }
  const groups: KarutaRow[][] = [];
  const count = () => groups.reduce((sum, group) => sum + group.length, 0);

  const ordered = orderByWeight(
    [...families.values()],
    (members) =>
      members.reduce((sum, row) => sum + weigh(row), 0) / members.length,
    random,
  );
  for (const members of ordered) {
    if (count() >= cardsFromFamilies) break;
    const group: KarutaRow[] = [];
    for (const row of orderByWeight(members, weigh, random)) {
      const room = KARUTA_CARDS - count() - group.length;
      if (group.length === FAMILY_CARDS || room === 0) break;
      if (canShareMat(row, [...groups.flat(), ...group])) group.push(row);
    }
    if (group.length > 1) groups.push(group);
  }

  const others = [
    ...orderByWeight(known, weigh, random),
    ...shuffle(rows, random),
  ];
  for (const row of others) {
    if (count() === KARUTA_CARDS) break;
    if (canShareMat(row, groups.flat())) groups.push([row]);
  }
  return count() === KARUTA_CARDS ? groups : null;
}

function drawGroups(
  rows: readonly KarutaRow[],
  weigh: (row: KarutaRow) => number,
  random: Random,
): KarutaRow[][] {
  for (let cards = CARDS_FROM_FAMILIES; cards >= 0; cards -= 1) {
    for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
      const groups = drawMat(rows, weigh, cards, random);
      if (groups) return groups;
    }
  }
  throw new Error("There are not enough karuta pairs for a mat");
}

export type KarutaPack = [KarutaRow[], KarutaRow[]];

export function drawPack(
  rows: readonly KarutaRow[],
  level: JlptLevel,
  records: readonly KarutaRecords[],
  random: Random,
): KarutaPack {
  const base = toLevelIndex(level);
  const groups = drawGroups(
    rows,
    (row) => getWeight(row, base, records),
    random,
  );

  const pack: KarutaPack = [[], []];
  for (const group of groups.sort((a, b) => b.length - a.length)) {
    for (const row of group) {
      const wanted = pack[0].length <= pack[1].length ? 0 : 1;
      const home = pack.findIndex(
        (side) =>
          side.length < KARUTA_PAIRS_EACH &&
          side.some(({ family }) => family === row.family),
      );
      pack[home === -1 ? wanted : home].push(row);
    }
  }
  return random() < 0.5 ? pack : [pack[1], pack[0]];
}
