import {
  attachRally,
  castRally,
  getRallyArrows,
  getRallyModifier,
  getRallyNoun,
  getRallyNouns,
  getRallyPuppets,
  isRallySpecial,
  type JlptLevel,
  judgeRally,
  listRallyOrders,
  type RallyArrow,
  type RallyChunkId,
  type RallySentence,
  type RallySpecial,
  type RallyState,
} from "@ie307/contracts";
import { pick } from "./rally.js";

const READS_RIGHT: Record<JlptLevel, number> = {
  N5: 0.8,
  N4: 0.85,
  N3: 0.9,
  N2: 0.94,
  N1: 0.97,
};
const PER_PIECE = 0.04;
const PER_UNKNOWN_SPECIAL = 0.12;
const LEAST_CHANCE = 0.2;
const REORDER_CHANCE = 0.4;
const SPECIAL_CHANCE = 0.75;

const READ_MIN_MS = 4_000;
const READ_PER_CHUNK_MS = 1_300;
const READ_SPREAD_MS = 4_000;
const MOST_OF_THE_TIME = 0.8;
const ATTACH_MIN_MS = 4_500;
const ATTACH_MAX_MS = 9_000;

export function getBotChance(
  { pieces }: RallySentence,
  level: JlptLevel,
  owned: RallySpecial[],
): number {
  const unknown = pieces
    .filter(isRallySpecial)
    .filter(({ type }) => !owned.includes(type)).length;
  return Math.max(
    LEAST_CHANCE,
    READS_RIGHT[level] -
      pieces.length * PER_PIECE -
      unknown * PER_UNKNOWN_SPECIAL,
  );
}

function castFreely(
  sentence: RallySentence,
  arrows: RallyArrow[],
  random: () => number,
): RallyArrow[] {
  const cast = new Map(
    getRallyNouns(sentence).map((noun) => [
      noun,
      getRallyModifier(sentence, noun) ?? pick(getRallyPuppets(noun), random),
    ]),
  );
  return arrows.map((arrow) => ({
    ...arrow,
    from: cast.get(getRallyNoun(arrow.from))!,
    to: cast.get(getRallyNoun(arrow.to))!,
  }));
}

export function readByWordOrder(sentence: RallySentence): RallyArrow[] {
  const [first, second] = getRallyNouns(sentence);
  return [
    {
      from: castRally(sentence, first),
      to: castRally(sentence, second),
      action: sentence.verb,
      stamp: getRallyArrows(sentence).at(-1)!.stamp,
    },
  ];
}

function ignoreModifier(
  sentence: RallySentence,
  arrows: RallyArrow[],
  random: () => number,
): RallyArrow[] {
  const known = sentence.pieces.flatMap((piece) =>
    piece.type === "modifier" ? [piece.puppet] : [],
  );
  if (known.length === 0) return arrows;
  const puppet = pick(known, random);
  const twin = getRallyPuppets(getRallyNoun(puppet)).find(
    (other) => other !== puppet,
  )!;
  const swap = (other: RallyArrow["from"]) => (other === puppet ? twin : other);
  return arrows.map((arrow) => ({
    ...arrow,
    from: swap(arrow.from),
    to: swap(arrow.to),
  }));
}

export function planBotAct(
  sentence: RallySentence,
  level: JlptLevel,
  owned: RallySpecial[],
  actMs: number,
  random: () => number = Math.random,
): { arrows: RallyArrow[]; ms: number } {
  const ms = Math.round(
    Math.min(
      actMs * MOST_OF_THE_TIME,
      READ_MIN_MS +
        sentence.order.length * READ_PER_CHUNK_MS +
        random() * READ_SPREAD_MS,
    ),
  );
  const right = castFreely(sentence, getRallyArrows(sentence), random);
  if (random() < getBotChance(sentence, level, owned)) {
    return { arrows: right, ms };
  }
  const wrong = [
    readByWordOrder(sentence),
    ignoreModifier(sentence, right, random),
    right.map((arrow) => ({ ...arrow, stamp: 1 as const })),
  ].filter((arrows) => judgeRally(sentence, arrows) !== null);
  const reversed = right.map((arrow) => ({
    ...arrow,
    from: arrow.to,
    to: arrow.from,
  }));
  return { arrows: wrong.length > 0 ? pick(wrong, random) : reversed, ms };
}

export function planBotHit(
  { sentence, offers }: Pick<RallyState, "sentence" | "offers">,
  random: () => number = Math.random,
): { offer: number | null; order: RallyChunkId[]; ms: number } {
  const all = (offers ?? []).map((piece, offer) => ({ piece, offer }));
  const specials = all.filter(({ piece }) => isRallySpecial(piece));
  const isSpecial = random() < SPECIAL_CHANCE;
  const choice =
    all.length === 0
      ? null
      : pick(isSpecial && specials.length > 0 ? specials : all, random);
  const next = choice ? attachRally(sentence, choice.piece) : sentence;
  const others = listRallyOrders(next).filter(
    (order) => order.join() !== next.order.join(),
  );
  return {
    offer: choice?.offer ?? null,
    order:
      others.length > 0 && random() < REORDER_CHANCE
        ? pick(others, random)
        : next.order,
    ms: Math.round(ATTACH_MIN_MS + random() * (ATTACH_MAX_MS - ATTACH_MIN_MS)),
  };
}
