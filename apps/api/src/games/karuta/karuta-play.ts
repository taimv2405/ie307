import type {
  GamePlayer,
  KarutaReadyRequest,
  KarutaSendRequest,
  KarutaState,
  KarutaTouchRequest,
} from "@ie307/contracts";
import { ConflictException } from "@nestjs/common";
import {
  type BotTouch,
  getPassMs,
  getSendMs,
  getStudyMs,
  planTouch,
} from "./karuta-bot.js";
import {
  addClip,
  calmDown,
  drawReading,
  getCallMs,
  getKarutaResult,
  getLatestAnswerMs,
  getListenMs,
  getSide,
  hasRightTouch,
  isEveryoneDone,
  isHalfway,
  judgeReading,
  type KarutaClip,
  type KarutaMatch,
  markReady,
  openMat,
  openSending,
  sendAnyCards,
  sendCard,
  shuffleMat,
  toKarutaView,
  touchCard,
} from "./karuta.js";
import { pick } from "./karuta-pack.js";

export const STUDY_MS = 80_000;
export const MEMORIZE_MS = 30_000;
export const SHUFFLE_MS = 14_000;
export const HURRY_MS = { study: 45_000, memorize: 15_000, shuffle: 8_000 };
export const CALM_MIN_MS = 1_300;
export const CALM_MAX_MS = 2_900;
export const RESULT_MS = 3_200;
export const SITUATION_RESULT_MS = 4_600;
export const SEND_MS = 6_000;
const LATE_MS = 50;
const BOT_LAG_MS = 700;

export type KarutaTable = {
  setClock(
    ms: number,
    onEnd: () => void,
    options?: { hasGrace?: boolean; isHidden?: boolean },
  ): void;
  setBotTimer(ms: number, act: () => void): void;
  publish(): void;
  finish(result: number | "draw"): void;
};

export class KarutaPlay {
  private calledAt = 0;
  private phaseEndsAt = 0;
  private botTouch: BotTouch | null = null;

  constructor(
    readonly match: KarutaMatch,
    private readonly table: KarutaTable,
    private readonly bot: GamePlayer | undefined,
  ) {}

  begin() {
    const { bot, match, table } = this;
    this.startReadyPhase(STUDY_MS);
    if (bot) {
      table.setBotTimer(getStudyMs(match.random), () => {
        markReady(match, bot.id);
        table.publish();
      });
    }
    table.publish();
  }

  view(viewerId: number, isFinished: boolean): KarutaState {
    return toKarutaView(this.match, viewerId, isFinished);
  }

  ready(playerId: number, { phase }: KarutaReadyRequest) {
    const { bot, match, table } = this;
    if (match.phase !== phase) {
      throw new ConflictException("This part is already over");
    }
    if (bot) markReady(match, bot.id);
    if (markReady(match, playerId)) {
      this.leaveReadyPhase();
      return;
    }
    if (this.phaseEndsAt - Date.now() > HURRY_MS[phase]) {
      this.startReadyPhase(HURRY_MS[phase]);
    }
    table.publish();
  }

  addClip(clip: KarutaClip) {
    addClip(this.match, clip);
    this.table.publish();
  }

  touch(playerId: number, request: KarutaTouchRequest) {
    const { match, table } = this;
    touchCard(match, playerId, request, Date.now() - this.calledAt);
    if (hasRightTouch(match)) this.addBotTouch(playerId);
    if (isEveryoneDone(match)) {
      this.settle();
      return;
    }
    if (hasRightTouch(match)) {
      const sinceCallMs = Date.now() - this.calledAt;
      table.setBotTimer(
        Math.max(0, getLatestAnswerMs(match) - sinceCallMs) + LATE_MS,
        () => this.settle(),
      );
    }
    table.publish();
  }

  send(playerId: number, request: KarutaSendRequest) {
    const { match, table } = this;
    sendCard(match, playerId, request);
    if (match.sending) table.publish();
    else this.goOn();
  }

  close() {
    this.match.clips = [];
  }

  private startReadyPhase(ms: number) {
    this.phaseEndsAt = Date.now() + ms;
    this.table.setClock(ms, () => this.leaveReadyPhase());
  }

  private leaveReadyPhase() {
    const { match, table } = this;
    if (match.phase !== "study") {
      this.callNext();
      return;
    }
    openMat(match);
    this.startReadyPhase(MEMORIZE_MS);
    table.publish();
  }

  private callNext() {
    const { match, table } = this;
    calmDown(match);
    const calmMs = CALM_MIN_MS + match.random() * (CALM_MAX_MS - CALM_MIN_MS);
    table.setClock(calmMs, () => this.call(), { isHidden: true });
    table.publish();
  }

  private call() {
    const { bot, match, table } = this;
    drawReading(match);
    this.calledAt = Date.now();
    table.setClock(getListenMs(match), () => this.settle(), {
      hasGrace: true,
    });
    if (bot) this.letBotListen(bot);
    table.publish();
  }

  private letBotListen(bot: GamePlayer) {
    const { match, table } = this;
    const plan = planTouch(match, bot);
    this.botTouch = plan;
    const isPass = plan.cardId === null;
    const ms = isPass
      ? getCallMs(match) + getPassMs(match.random)
      : plan.reactionMs;
    if (!isPass && ms > getListenMs(match)) return;
    const { turn } = match;
    table.setBotTimer(ms + BOT_LAG_MS, () =>
      this.touch(bot.id, { turn, ...plan, voice: "machine" }),
    );
  }

  private addBotTouch(playerId: number) {
    const { bot, botTouch, match } = this;
    if (!bot || playerId === bot.id || isEveryoneDone(match)) return;
    const mine = match.reading!.touches.at(-1)!;
    const isFaster =
      botTouch !== null &&
      botTouch.cardId !== null &&
      botTouch.reactionMs < mine.timeMs!;
    touchCard(
      match,
      bot.id,
      {
        turn: match.turn,
        cardId: isFaster ? botTouch.cardId : null,
        reactionMs: botTouch?.reactionMs ?? 0,
        voice: "machine",
      },
      0,
    );
  }

  private settle() {
    const { match, table } = this;
    if (match.phase !== "listen") return;
    const { situation } = judgeReading(match);
    this.botTouch = null;
    table.setClock(situation ? SITUATION_RESULT_MS : RESULT_MS, () =>
      this.leaveResult(),
    );
    table.publish();
  }

  private leaveResult() {
    const { bot, match, table } = this;
    const { sending } = match;
    if (!sending) {
      this.goOn();
      return;
    }
    openSending(match);
    if (getSide(match, sending.playerId).length <= sending.count) {
      sendAnyCards(match);
      this.goOn();
      return;
    }
    table.setClock(
      SEND_MS,
      () => {
        sendAnyCards(match);
        this.goOn();
      },
      { hasGrace: true },
    );
    if (bot?.id === sending.playerId) this.letBotSend(bot);
    table.publish();
  }

  private letBotSend(bot: GamePlayer) {
    const { match, table } = this;
    table.setBotTimer(getSendMs(match.random), () => {
      const { id } = pick(getSide(match, bot.id), match.random);
      this.send(bot.id, { turn: match.turn, cardId: id });
      if (match.sending) this.letBotSend(bot);
    });
  }

  private goOn() {
    const { match, table } = this;
    const result = getKarutaResult(match);
    if (result !== null) {
      table.finish(result);
      return;
    }
    if (isHalfway(match)) {
      shuffleMat(match);
      this.startReadyPhase(SHUFFLE_MS);
      table.publish();
      return;
    }
    this.callNext();
  }
}
