import { type GamePlayer, getSpeechMs, KARUTA_HOME_MS } from "@ie307/contracts";
import {
  calmDown,
  drawReading,
  getCallMs,
  getKarutaResult,
  getListenMs,
  isHalfway,
  judgeReading,
  LATEST_START_MS,
  type KarutaMatch,
  type KarutaReading,
  openSending,
  sendAnyCards,
  shuffleMat,
  touchCard,
  getMat,
} from "../src/games/karuta/karuta.js";
import { type BotTouch, planTouch } from "../src/games/karuta/karuta-bot.js";
import { pick, type Random } from "../src/games/karuta/karuta-pack.js";

export type Strategy = (match: KarutaMatch, player: GamePlayer) => BotTouch;

export const jumpAtNoun: Strategy = (match) => {
  const { row } = match.reading!;
  const fit = getMat(match).filter((card) => card.row.noun === row.noun);
  const particleMs = getSpeechMs(row.particle) - getSpeechMs("");
  return {
    cardId: fit.length > 0 ? pick(fit, match.random).id : null,
    reactionMs: Math.round(
      getCallMs(match) - particleMs + 700 + match.random() * 500,
    ),
  };
};

export const waitForParticle: Strategy = (match) => ({
  cardId: match.reading!.cardId,
  reactionMs: Math.round(getCallMs(match) + 700 + match.random() * 500),
});

export const hurry: Strategy = (match, player) => {
  const { row } = match.reading!;
  const plan = planTouch(match, player);
  const rivals = getMat(match).filter((card) => card.row.noun === row.noun);
  const particleMs = getSpeechMs(row.particle) - getSpeechMs("");
  if (plan.cardId === null && match.reading!.cardId !== null) return plan;
  return {
    cardId: rivals.length > 0 ? pick(rivals, match.random).id : null,
    reactionMs: plan.reactionMs - particleMs - 260 * (rivals.length - 1),
  };
};

export function toRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function playOut(
  match: KarutaMatch,
  strategies: [Strategy, Strategy],
  onReading: (reading: KarutaReading) => void = () => {},
) {
  const { players } = match;
  let ms = 60_000 + 25_000;
  for (;;) {
    calmDown(match);
    ms += 2_100;
    drawReading(match);
    onReading(match.reading!);
    const plans = players
      .map((player, index) => ({ player, ...strategies[index](match, player) }))
      .sort((a, b) => a.reactionMs - b.reactionMs);
    let waited = getListenMs(match);
    for (const { player, cardId, reactionMs } of plans) {
      if (reactionMs > waited) continue;
      touchCard(
        match,
        player.id,
        { turn: match.turn, cardId, reactionMs, voice: "machine" },
        0,
      );
      if (cardId === match.reading!.cardId && cardId !== null) {
        waited = reactionMs + KARUTA_HOME_MS + LATEST_START_MS;
      }
    }
    const isPassed = match.reading!.touches.every((t) => t.cardId === null);
    ms += isPassed ? getCallMs(match) + 2_600 : waited;
    const { situation } = judgeReading(match);
    ms += situation ? 4_600 : 3_200;
    if (match.sending) {
      ms += 2_800;
      openSending(match);
      sendAnyCards(match);
    }
    const result = getKarutaResult(match);
    if (result !== null) {
      return { result, ms, turns: match.turn };
    }
    if (isHalfway(match)) {
      shuffleMat(match);
      ms += 11_000;
    }
  }
}
