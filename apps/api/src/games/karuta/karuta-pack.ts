import {
  JLPT_LEVELS,
  type JlptLevel,
  KARUTA_CARDS,
  KARUTA_PAIRS_EACH,
  toHiragana,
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
const ENOUGH_FAMILY_CARDS = 10;
const ATTEMPTS = 40;
const MISSED_WEIGHT = 1.5;
const TAKEN_WEIGHT = 0.4;

export const toLevelIndex = (level: JlptLevel) => JLPT_LEVELS.indexOf(level);

const toHeard = ({ nounReading, particle }: KarutaRow) =>
  toHiragana(nounReading) + particle;

export function fitsCall(call: KarutaRow, card: KarutaRow): boolean {
  return (
    toHeard(call) === toHeard(card) ||
    call.verb === card.verb ||
    call.verbReading === card.verbReading ||
    call.alsoFits.includes(card.id)
  );
}

export function mightFitCall(call: KarutaRow, card: KarutaRow): boolean {
  return !fitsCall(call, card) && call.mightFit.includes(card.id);
}

const APART = 0;
const WEAK_CLASH = 1;
const CLASH = 2;

function getClash(a: KarutaRow, b: KarutaRow): number {
  if (fitsCall(a, b) || fitsCall(b, a)) return CLASH;
  return mightFitCall(a, b) || mightFitCall(b, a) ? WEAK_CLASH : APART;
}

export const canShareMat = (row: KarutaRow, others: readonly KarutaRow[]) =>
  others.every((other) => getClash(row, other) !== CLASH);

export const canShareWell = (row: KarutaRow, others: readonly KarutaRow[]) =>
  others.every((other) => getClash(row, other) === APART);

const clashTables = new WeakMap<
  readonly KarutaRow[],
  Map<KarutaRow, Map<KarutaRow, number>>
>();

function getClashTable(rows: readonly KarutaRow[]) {
  const known = clashTables.get(rows);
  if (known) return known;
  const table = new Map(
    rows.map((row) => [
      row,
      new Map(rows.map((other) => [other, getClash(row, other)])),
    ]),
  );
  clashTables.set(rows, table);
  return table;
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

type Deal = {
  rows: readonly KarutaRow[];
  weigh: (row: KarutaRow) => number;
  allowed: number;
  random: Random;
};

function drawMat(
  { rows, weigh, allowed, random }: Deal,
  cardsFromFamilies: number,
): KarutaRow[][] | null {
  const table = getClashTable(rows);
  let free = new Set(rows);
  let count = 0;
  function take(row: KarutaRow) {
    const clashes = table.get(row)!;
    count += 1;
    free = new Set(
      [...free].filter(
        (other) => other !== row && clashes.get(other)! <= allowed,
      ),
    );
  }

  const known = rows.filter((row) => weigh(row) > 0);
  const families = new Map<string, KarutaRow[]>();
  for (const row of known) {
    families.set(row.family, [...(families.get(row.family) ?? []), row]);
  }
  const groups: KarutaRow[][] = [];
  const ordered = orderByWeight(
    [...families.values()],
    (members) =>
      members.reduce((sum, row) => sum + weigh(row), 0) / members.length,
    random,
  );
  for (const members of ordered) {
    if (count >= cardsFromFamilies) break;
    const [first, ...more] = orderByWeight(members, weigh, random).filter(
      (row) => free.has(row),
    );
    const isGroup = more.some((row) => table.get(first)!.get(row)! <= allowed);
    if (!isGroup || count > KARUTA_CARDS - 2) continue;
    const group = [first];
    take(first);
    for (const row of more) {
      if (group.length === FAMILY_CARDS || count === KARUTA_CARDS) break;
      if (!free.has(row)) continue;
      group.push(row);
      take(row);
    }
    groups.push(group);
  }

  const others = [
    ...orderByWeight(known, weigh, random),
    ...shuffle(rows, random),
  ];
  for (const row of others) {
    if (count === KARUTA_CARDS || free.size + count < KARUTA_CARDS) break;
    if (!free.has(row)) continue;
    groups.push([row]);
    take(row);
  }
  return count === KARUTA_CARDS ? groups : null;
}

const countFamilyCards = (groups: KarutaRow[][]) =>
  groups.reduce((sum, group) => sum + (group.length > 1 ? group.length : 0), 0);

function drawGroups(deal: Omit<Deal, "allowed">): KarutaRow[][] {
  for (const allowed of [APART, WEAK_CLASH]) {
    let best: KarutaRow[][] | null = null;
    for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
      const target = CARDS_FROM_FAMILIES - (attempt % 4) * 2;
      const groups = drawMat({ ...deal, allowed }, target);
      if (!groups) continue;
      if (countFamilyCards(groups) >= ENOUGH_FAMILY_CARDS) return groups;
      if (!best || countFamilyCards(groups) > countFamilyCards(best)) {
        best = groups;
      }
    }
    if (best) return best;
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
  const groups = drawGroups({
    rows,
    weigh: (row) => getWeight(row, base, records),
    random,
  });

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
