import type { GamePlayer, JlptLevel } from "@ie307/contracts";
import { getCallMs, getMat, type KarutaMatch, type MatCard } from "./karuta.js";
import {
  fitsCall,
  mightFitCall,
  pick,
  type Random,
  toLevelIndex,
} from "./karuta-pack.js";

type Skill = {
  thinkMs: number;
  knows: number;
  slips: number;
  spread: number;
};

const SKILLS: Record<JlptLevel, Skill> = {
  N5: { thinkMs: 1_750, knows: 0.76, slips: 0.13, spread: 0.3 },
  N4: { thinkMs: 1_550, knows: 0.81, slips: 0.11, spread: 0.28 },
  N3: { thinkMs: 1_350, knows: 0.86, slips: 0.09, spread: 0.26 },
  N2: { thinkMs: 1_150, knows: 0.9, slips: 0.07, spread: 0.25 },
  N1: { thinkMs: 950, knows: 0.94, slips: 0.05, spread: 0.24 },
};
const FASTEST_MS = 380;
const RIVAL_MS = 260;
const LEVEL_MS = 260;
const LEVEL_KNOWS = 0.09;
const SITUATION_MS = 250;
const CHASE_SHARE = 0.055;
const LEARNS = 0.06;

export type BotTouch = { cardId: number | null; reactionMs: number };

function drawNormal(random: Random): number {
  const radius = Math.sqrt(-2 * Math.log(1 - random()));
  return radius * Math.cos(2 * Math.PI * random());
}

const isRival = (card: MatCard, { row }: { row: MatCard["row"] }) =>
  card.row.noun === row.noun || card.row.family === row.family;

export function planTouch(match: KarutaMatch, bot: GamePlayer): BotTouch {
  const { random, players } = match;
  const reading = match.reading!;
  const mat = getMat(match);
  const skill = SKILLS[bot.level];
  const rivals = mat.filter(
    (card) =>
      isRival(card, reading) &&
      !fitsCall(reading.row, card.row) &&
      !mightFitCall(reading.row, card.row),
  );
  const harder = Math.max(
    0,
    toLevelIndex(reading.row.level) - toLevelIndex(bot.level),
  );
  const reads = match.log.get(reading.row.id)?.reads ?? 1;
  const lead = bot.score - players.find(({ id }) => id !== bot.id)!.score;
  const pace = Math.min(1.35, Math.max(0.75, 1 - lead * CHASE_SHARE));

  const thinkMs =
    (skill.thinkMs +
      rivals.length * RIVAL_MS +
      harder * LEVEL_MS +
      (reading.isSituation ? SITUATION_MS : 0)) *
    pace *
    Math.exp(drawNormal(random) * skill.spread);
  const reactionMs = Math.round(
    getCallMs(match) + Math.max(FASTEST_MS, thinkMs),
  );

  const isSlip = random() < skill.slips * (reading.cardId === null ? 1.6 : 1);
  if (isSlip && rivals.length > 0) {
    return { cardId: pick(rivals, random).id, reactionMs };
  }
  const knows = skill.knows - harder * LEVEL_KNOWS + (reads - 1) * LEARNS;
  return {
    cardId: reading.cardId !== null && random() < knows ? reading.cardId : null,
    reactionMs,
  };
}

export const getPassMs = (random: Random) => 1_200 + random() * 1_400;
export const getSendMs = (random: Random) => 1_100 + random() * 1_300;
export const getStudyMs = (random: Random) => 5_000 + random() * 6_000;
