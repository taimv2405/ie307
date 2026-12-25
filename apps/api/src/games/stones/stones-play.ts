import type {
  AnswerFinalWordRequest,
  GamePlayer,
  OpenColumnRequest,
  StonesState,
  TurnStoneRequest,
} from "@ie307/contracts";
import type { NounSource } from "../noun-dictionary.js";
import {
  chooseStone,
  getFinalDelay,
  getGuessDelay,
  getReadyDelay,
  getTurnDelay,
  readFinalWord,
  thinkOfReading,
} from "./stones-bot.js";
import {
  answerFinalWord,
  CLOSING_MS,
  continueStones,
  FINAL_MS,
  getStonesResult,
  isFinalDone,
  markReady,
  openColumn,
  passTurn,
  REVEAL_MS,
  type StonesMatch,
  timeOutTurn,
  toStonesView,
  TURN_MS,
  turnStone,
} from "./stones.js";

export type StonesTable = {
  setClock(ms: number, onEnd: () => void, hasGrace: boolean): void;
  setBotTimer(ms: number, act: () => void): void;
  publish(): void;
  finish(result: number | "draw"): void;
};

type Find = NounSource["find"];
const findNothing: Find = () => [];

export class StonesPlay {
  constructor(
    readonly match: StonesMatch,
    private readonly table: StonesTable,
    private readonly bot: GamePlayer | undefined,
  ) {}

  begin() {
    this.startPhase();
  }

  view(viewerId: number, isFinished: boolean): StonesState {
    return toStonesView(this.match, viewerId, isFinished);
  }

  turnStone(playerId: number, request: TurnStoneRequest) {
    turnStone(this.match, playerId, request);
    this.table.publish();
  }

  openColumn(playerId: number, request: OpenColumnRequest, find: Find) {
    openColumn(this.match, playerId, request, find);
    this.startPhase();
  }

  pass(playerId: number, turn: number) {
    passTurn(this.match, playerId, turn);
    this.startPhase();
  }

  ready(playerId: number, turn: number) {
    if (markReady(this.match, playerId, turn)) this.leaveReveal();
    else this.table.publish();
  }

  answerFinal(playerId: number, request: AnswerFinalWordRequest, find: Find) {
    answerFinalWord(this.match, playerId, request, find);
    if (isFinalDone(this.match)) this.close();
    else this.table.publish();
  }

  private leaveReveal() {
    continueStones(this.match);
    this.startPhase();
  }

  private startPhase() {
    const { match, table } = this;
    if (match.phase === "reveal") {
      table.setClock(REVEAL_MS, () => this.leaveReveal(), false);
      this.letBotContinue();
    } else if (match.phase === "final") {
      table.setClock(FINAL_MS, () => this.close(), true);
      this.letBotAnswer(0);
    } else {
      const player = match.players.find(({ id }) => id === match.turnId)!;
      const endTurn = () => {
        timeOutTurn(match);
        this.startPhase();
      };
      table.setClock(TURN_MS[player.level], endTurn, true);
      if (player.id === this.bot?.id) this.letBotDig(player);
    }
    table.publish();
  }

  private close() {
    this.match.phase = "closing";
    this.table.setClock(
      CLOSING_MS,
      () => this.table.finish(getStonesResult(this.match)),
      false,
    );
    this.table.publish();
  }

  private letBotContinue() {
    const { bot, match, table } = this;
    if (!bot) return;
    table.setBotTimer(getReadyDelay(), () => this.ready(bot.id, match.turn));
  }

  private letBotDig(bot: GamePlayer) {
    const { match, table } = this;
    const choice = chooseStone(match, bot.id);
    if (!choice) {
      this.letBotGuess(bot);
      return;
    }
    table.setBotTimer(getTurnDelay(bot.level), () => {
      this.turnStone(bot.id, { turn: match.turn, ...choice });
      this.letBotGuess(bot);
    });
  }

  private letBotGuess(bot: GamePlayer) {
    const { match, table } = this;
    table.setBotTimer(getGuessDelay(bot.level), () => {
      const guess = thinkOfReading(match, bot.id, bot.level);
      if (!guess) {
        this.pass(bot.id, match.turn);
        return;
      }
      const { column, reading } = guess;
      this.openColumn(
        bot.id,
        { turn: match.turn, column, answers: [reading] },
        findNothing,
      );
    });
  }

  private letBotAnswer(index: number) {
    const { bot, match, table } = this;
    const target = bot && match.finals.get(bot.id)?.[index];
    if (!target) return;
    table.setBotTimer(getFinalDelay(bot.level), () => {
      const reading = readFinalWord(target.word, bot.level);
      this.answerFinal(bot.id, { index, answers: [reading] }, findNothing);
      if (match.phase === "final") this.letBotAnswer(index + 1);
    });
  }
}
