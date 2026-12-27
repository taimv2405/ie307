import { randomUUID } from "node:crypto";
import {
  type GameKind,
  type GamePlayer,
  type GameState,
  type HuntObjectId,
  type HuntPhotoResponse,
  type HuntState,
  type KarutaState,
  type RallyActRequest,
  type RallyHitRequest,
  type RallyState,
  type RoomGamesResponse,
  type SayWordResponse,
  SHIRITORI_HINTS,
  SHIRITORI_LIVES,
  type ShiritoriHintResponse,
  type ShiritoriMiss,
  type ShiritoriState,
} from "@ie307/contracts";
import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, eq, or } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import { gameResults } from "../db/schema.js";
import {
  type PushContent,
  PushService,
} from "../notifications/push.service.js";
import { SocialService } from "../social/social.service.js";
import { SocialRealtimeHub } from "../social/ws-hub.js";
import {
  drawTargets,
  endRound,
  getHuntResult,
  planBotFind,
  REVEAL_MS,
  ROUND_MS,
  startHunt,
  startNextRound,
  voteToSkip,
} from "./hunt.js";
import { startKaruta } from "./karuta/karuta.js";
import { KarutaPlay } from "./karuta/karuta-play.js";
import { type KarutaDeal, KarutaStore } from "./karuta/karuta-store.js";
import { NounDictionary, type NounSource } from "./noun-dictionary.js";
import { ObjectDetector } from "./object-detector.js";
import { planBotAct, planBotHit } from "./rally/bot.js";
import {
  act,
  ATTACH_MS,
  getActMs,
  getRallyResult,
  getReady,
  hit,
  hitAnything,
  REVEAL_MS as RALLY_REVEAL_MS,
  startNextPoint,
  startRally,
  viewRally,
} from "./rally/rally.js";
import {
  getHint,
  getShiritoriResult,
  loseLife,
  sayWord,
  startShiritori,
  thinkOfWord,
  TURN_MS,
} from "./shiritori.js";
import { StonesLibrary } from "./stones/stones-library.js";
import { StonesPlay } from "./stones/stones-play.js";
import { startStones } from "./stones/stones.js";

const INVITE_MS = 60_000;
const BOT_ACCEPT_MS = 1_600;
const BOT_THINK_MIN_MS = 3_500;
const BOT_THINK_MAX_MS = 9_000;
const BOT_GIVES_UP_MS = 12_000;
/** An answer given in the last second may still be on its way. */
const GRACE_MS = 1_000;
/** How long the result stays for someone who reopens the game. */
const KEEP_FINISHED_MS = 10 * 60_000;

const INVITE_TEXTS: Record<GameKind, PushContent["body"]> = {
  shiritori: {
    en: "Challenges you to a game of shiritori",
    vi: "Thách bạn chơi nối từ shiritori",
  },
  hunt: {
    en: "Challenges you to an object hunt",
    vi: "Thách bạn chơi săn đồ vật",
  },
  karuta: {
    en: "Challenges you to Rival's voice karuta",
    vi: "Thách bạn chơi Karuta giọng đối thủ",
  },
  stones: {
    en: "Challenges you to Stone tablets",
    vi: "Thách bạn giải Phiến đá hai thứ tiếng",
  },
  rally: {
    en: "Challenges you to a sentence rally",
    vi: "Thách bạn chơi quần vợt câu",
  },
};

type Game = {
  id: string;
  roomId: string;
  kind: GameKind;
  revision: number;
  status: GameState["status"];
  invitedById: number;
  players: GamePlayer[];
  endsAt: number | null;
  turnMs: number | null;
  winnerId: number | null;
  endReason: GameState["endReason"];
  shiritori: ShiritoriState | null;
  hunt: HuntState | null;
  karuta: KarutaPlay | null;
  karutaDeal: KarutaDeal | null;
  stones: StonesPlay | null;
  rally: RallyState | null;
  targets: HuntObjectId[];
  /** Photos that arrived in time and are still being looked at. */
  photos: Map<number, Promise<unknown>>;
  timer: NodeJS.Timeout | null;
  botTimer: NodeJS.Timeout | null;
};

function getKarutaView(
  { karuta, status }: Game,
  viewerId: number | null,
): KarutaState | null {
  if (viewerId === null || !karuta) return null;
  return karuta.view(viewerId, status === "finished");
}

function toState(game: Game, viewerId: number | null = null): GameState {
  return {
    id: game.id,
    roomId: game.roomId,
    kind: game.kind,
    revision: game.revision,
    status: game.status,
    invitedById: game.invitedById,
    players: game.players,
    endsInMs:
      game.endsAt === null ? null : Math.max(0, game.endsAt - Date.now()),
    turnMs: game.turnMs,
    winnerId: game.winnerId,
    endReason: game.endReason,
    shiritori: game.shiritori,
    hunt: game.hunt,
    karuta: getKarutaView(game, viewerId),
    stones:
      viewerId === null || !game.stones
        ? null
        : game.stones.view(viewerId, game.status === "finished"),
    rally: game.rally && viewRally(game.rally, viewerId),
  };
}

/** Games live in memory, as the API runs as a single instance. */
@Injectable()
export class GamesService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GamesService.name);
  /** The current or last game of each chat. */
  private readonly games = new Map<string, Game>();
  private readonly resultListeners = new Set<(playerIds: number[]) => void>();

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly hub: SocialRealtimeHub,
    private readonly social: SocialService,
    private readonly push: PushService,
    private readonly dictionary: NounDictionary,
    private readonly detector: ObjectDetector,
    private readonly stonesLibrary: StonesLibrary,
    private readonly karutaStore: KarutaStore,
  ) {}

  onModuleInit() {
    this.social.onRoomClosed((roomId, closedById) => {
      const game = this.games.get(roomId);
      if (game) this.endByLeaving(game, closedById);
    });
  }

  onModuleDestroy() {
    for (const game of this.games.values()) this.clearTimers(game);
    this.games.clear();
  }

  /** Tells who played once a result is saved. */
  onResult(listener: (playerIds: number[]) => void) {
    this.resultListeners.add(listener);
  }

  async getRoomGames(
    userId: number,
    roomId: string,
  ): Promise<RoomGamesResponse> {
    const room = await this.social.assertRoomMember(userId, roomId);
    const partnerId = room.userAId === userId ? room.userBId : room.userAId;
    const results = await this.db
      .select({ winnerId: gameResults.winnerId })
      .from(gameResults)
      .where(
        or(
          and(
            eq(gameResults.playerAId, userId),
            eq(gameResults.playerBId, partnerId),
          ),
          and(
            eq(gameResults.playerAId, partnerId),
            eq(gameResults.playerBId, userId),
          ),
        ),
      );
    const wins = results.filter(({ winnerId }) => winnerId === userId).length;
    const draws = results.filter(({ winnerId }) => winnerId === null).length;
    const game = this.games.get(roomId);
    return {
      game: game ? toState(game, userId) : null,
      record: { wins, draws, losses: results.length - wins - draws },
    };
  }

  async invite(
    userId: number,
    roomId: string,
    kind: GameKind,
  ): Promise<GameState> {
    const [player, partner] = await this.social.getRoomPlayers(userId, roomId);
    const current = this.games.get(roomId);
    if (current?.status === "playing") {
      throw new ConflictException("A game is already being played here");
    }
    if (current?.status === "invited") {
      if (current.invitedById === partner.id && current.kind === kind) {
        return this.answerInvite(userId, roomId, true);
      }
      this.cancel(current);
    }
    if (current) this.clearTimers(current);

    const game: Game = {
      id: randomUUID(),
      roomId,
      kind,
      revision: 0,
      status: "invited",
      invitedById: userId,
      players: [player, partner].map(({ id, level }) => ({
        id,
        level,
        score: 0,
        lives: kind === "shiritori" ? SHIRITORI_LIVES : 0,
        hints: kind === "shiritori" ? SHIRITORI_HINTS : 0,
      })),
      endsAt: null,
      turnMs: null,
      winnerId: null,
      endReason: null,
      shiritori: null,
      hunt: null,
      karuta: null,
      karutaDeal: null,
      stones: null,
      rally: null,
      targets: [],
      photos: new Map(),
      timer: null,
      botTimer: null,
    };
    this.games.set(roomId, game);
    this.setClock(game, INVITE_MS, () => this.cancel(game));

    // Both take a moment the first time, so they start before the answer.
    const ready = this.prepare(game);
    if (this.social.isVirtualPartner(partner.id)) {
      this.setBotTimer(game, BOT_ACCEPT_MS, () => {
        ready.then(
          () => {
            if (game.status === "invited") this.start(game);
          },
          () => this.cancel(game),
        );
      });
    } else if (!this.hub.isUserLooking(partner.id)) {
      void this.push.send(partner.id, {
        kind: "games",
        title: player.name,
        body: INVITE_TEXTS[kind],
        data: { roomId },
      });
    }
    ready.catch((error: unknown) => {
      this.logger.warn(`The game is not ready: ${String(error)}`);
    });
    return this.publish(game);
  }

  async answerInvite(
    userId: number,
    roomId: string,
    accept: boolean,
  ): Promise<GameState> {
    const game = await this.getGame(userId, roomId);
    if (game.status !== "invited") {
      throw new ConflictException("The invitation is no longer open");
    }
    // Whoever invited can only take it back.
    if (!accept || game.invitedById === userId) return this.cancel(game);

    await this.prepare(game);
    if (game.status !== "invited") {
      throw new ConflictException("The invitation is no longer open");
    }
    this.start(game);
    return toState(game, userId);
  }

  async leave(userId: number, roomId: string): Promise<GameState> {
    const game = await this.getGame(userId, roomId);
    this.endByLeaving(game, userId);
    return toState(game, userId);
  }

  /** Gives up a turn of shiritori, or asks for another object to find. */
  async skip(userId: number, roomId: string): Promise<GameState> {
    const game = await this.getPlaying(userId, roomId);
    if (game.shiritori) {
      if (game.shiritori.turnId !== userId) {
        throw new ConflictException("It is not your turn");
      }
      this.missTurn(game, "passed");
    } else if (game.hunt?.phase === "searching") {
      const { players, hunt: state, targets } = game;
      const bot = this.getBot(game);
      if (bot) voteToSkip({ players, state, targets }, bot.id);
      if (voteToSkip({ players, state, targets }, userId)) {
        this.finishRound(game, null);
      } else {
        this.publish(game);
      }
    }
    return toState(game, userId);
  }

  async actInRally(
    userId: number,
    roomId: string,
    request: RallyActRequest,
  ): Promise<GameState> {
    return this.playRally(userId, roomId, (game, state) => {
      if (!act({ players: game.players, state }, userId, request)) return false;
      this.continueRally(game);
      return true;
    });
  }

  async hitInRally(
    userId: number,
    roomId: string,
    request: RallyHitRequest,
  ): Promise<GameState> {
    return this.playRally(userId, roomId, (game, state) => {
      if (!hit({ players: game.players, state }, userId, request)) return false;
      this.continueRally(game);
      return true;
    });
  }

  async nextInRally(
    userId: number,
    roomId: string,
    turn: number,
  ): Promise<GameState> {
    return this.playRally(userId, roomId, (game, state) => {
      if (state.phase !== "reveal" || state.turn !== turn) return false;
      if (getReady({ players: game.players, state }, userId, turn)) {
        this.endReveal(game);
      } else {
        this.publish(game);
      }
      return true;
    });
  }

  private async playRally(
    userId: number,
    roomId: string,
    play: (game: Game, state: RallyState) => boolean,
  ): Promise<GameState> {
    const game = await this.getPlaying(userId, roomId);
    if (!game.rally || !play(game, game.rally)) {
      throw new ConflictException("This move is not possible now");
    }
    return toState(game, userId);
  }

  async say(
    userId: number,
    roomId: string,
    candidates: string[],
  ): Promise<SayWordResponse> {
    await this.getPlaying(userId, roomId);
    const dictionary = await this.dictionary.load();
    // The turn may have ended while the dictionary was loading.
    const game = await this.getPlaying(userId, roomId);
    const { players, shiritori: state } = game;
    if (!state) throw new ConflictException("This is not a word game");

    const result = sayWord({ players, state }, userId, candidates, dictionary);
    if (result.problem === null) this.continueShiritori(game);
    return { ...result, game: toState(game, userId) };
  }

  async getHint(
    userId: number,
    roomId: string,
  ): Promise<ShiritoriHintResponse> {
    const dictionary = await this.dictionary.load();
    const game = await this.getPlaying(userId, roomId);
    const player = game.players.find(({ id }) => id === userId)!;
    if (game.shiritori?.turnId !== userId || player.hints === 0) {
      throw new ConflictException("There is no hint to give");
    }
    const hint = getHint(game.shiritori, dictionary);
    if (!hint) throw new NotFoundException("No common word starts like this");
    player.hints -= 1;
    return { ...hint, game: this.publish(game) };
  }

  async checkPhoto(
    userId: number,
    roomId: string,
    round: number,
    photo: Buffer,
  ): Promise<HuntPhotoResponse> {
    const game = await this.getPlaying(userId, roomId);
    const isOpen = () =>
      game.status === "playing" &&
      game.hunt?.round === round &&
      game.hunt.phase === "searching";
    if (!isOpen())
      return { found: false, seenIds: [], game: toState(game, userId) };
    if (game.photos.has(userId)) {
      throw new ConflictException("Your last photo is still being checked");
    }

    const job = this.detector.detect(photo);
    game.photos.set(userId, job);
    let seen: HuntObjectId[];
    try {
      seen = await job;
    } finally {
      game.photos.delete(userId);
    }
    const targetId = game.targets[(round - 1) % game.targets.length];
    const found = seen.includes(targetId);
    if (found && isOpen()) this.finishRound(game, userId);
    return {
      found,
      seenIds: seen.filter((id) => id !== targetId),
      game: toState(game, userId),
    };
  }

  async playStones(
    userId: number,
    roomId: string,
    act: (stones: StonesPlay, find: NounSource["find"]) => void,
  ): Promise<GameState> {
    await this.getPlaying(userId, roomId);
    const dictionary = await this.dictionary.load();
    const game = await this.getPlaying(userId, roomId);
    if (!game.stones) throw new ConflictException("This is not Stone tablets");
    act(game.stones, (text) => dictionary.find(text));
    return toState(game, userId);
  }

  async playKaruta<T>(
    userId: number,
    roomId: string,
    act: (karuta: KarutaPlay) => T,
  ): Promise<{ result: T; game: GameState }> {
    const game = await this.getPlaying(userId, roomId);
    if (!game.karuta) throw new ConflictException("This is not karuta");
    const result = act(game.karuta);
    return { result, game: toState(game, userId) };
  }

  private async getGame(userId: number, roomId: string): Promise<Game> {
    await this.social.assertRoomMember(userId, roomId);
    const game = this.games.get(roomId);
    if (!game) throw new NotFoundException("There is no game in this chat");
    return game;
  }

  private async getPlaying(userId: number, roomId: string): Promise<Game> {
    const game = await this.getGame(userId, roomId);
    if (game.status !== "playing") {
      throw new ConflictException("The game is over");
    }
    return game;
  }

  private async prepare(game: Game): Promise<void> {
    const { kind, players } = game;
    if (kind === "karuta") {
      game.karutaDeal = await this.karutaStore.load(
        players.map(({ id }) => id),
      );
    }
    if (kind === "stones") await this.stonesLibrary.load();
    if (kind === "hunt") await this.detector.prepare();
    else if (kind === "shiritori") await this.dictionary.load();
  }

  private publish(game: Game): GameState {
    game.revision += 1;
    for (const { id } of game.players) {
      this.hub.sendToUser(id, {
        type: "game",
        roomId: game.roomId,
        game: toState(game, id),
      });
    }
    return toState(game);
  }

  private clearTimers(game: Game) {
    if (game.timer) clearTimeout(game.timer);
    if (game.botTimer) clearTimeout(game.botTimer);
    game.timer = null;
    game.botTimer = null;
  }

  private setClock(game: Game, ms: number, onEnd: () => void, graceMs = 0) {
    this.clearTimers(game);
    game.turnMs = ms;
    game.endsAt = Date.now() + ms;
    game.timer = setTimeout(onEnd, ms + graceMs);
  }

  private setBotTimer(game: Game, ms: number, act: () => void) {
    if (game.botTimer) clearTimeout(game.botTimer);
    game.botTimer = setTimeout(act, ms);
  }

  private getBot(game: Game): GamePlayer | undefined {
    return game.players.find(({ id }) => this.social.isVirtualPartner(id));
  }

  private cancel(game: Game): GameState {
    if (game.status !== "invited") return toState(game, null);
    this.clearTimers(game);
    game.status = "cancelled";
    game.endsAt = null;
    game.turnMs = null;
    if (this.games.get(game.roomId) === game) this.games.delete(game.roomId);
    return this.publish(game);
  }

  private start(game: Game): GameState {
    game.status = "playing";
    if (game.kind === "shiritori") {
      // The one who was invited begins, unless that is a simulated learner.
      const invited = game.players.find(({ id }) => id !== game.invitedById)!;
      game.shiritori = startShiritori(
        this.getBot(game) ? game.invitedById : invited.id,
      );
      return this.startTurn(game);
    }
    if (game.kind === "karuta") return this.startKaruta(game);
    if (game.kind === "stones") return this.startStones(game);
    if (game.kind === "rally") {
      game.rally = startRally(game.players, this.getStarterId(game));
      return this.continueRally(game);
    }
    game.targets = drawTargets();
    game.hunt = startHunt(game.targets);
    return this.startSearch(game);
  }

  private getStarterId(game: Game): number {
    const invited = game.players.find(({ id }) => id !== game.invitedById)!;
    return this.getBot(game) ? game.invitedById : invited.id;
  }

  private finish(game: Game, result: number | "draw", left = false) {
    this.clearTimers(game);
    game.status = "finished";
    game.winnerId = result === "draw" ? null : result;
    game.endReason = left ? "left" : result === "draw" ? "draw" : "won";
    game.endsAt = null;
    game.turnMs = null;
    this.publish(game);
    if (game.karuta) {
      game.karuta.close();
      const { match } = game.karuta;
      const people = game.players
        .map(({ id }) => id)
        .filter((id) => !this.social.isVirtualPartner(id));
      this.karutaStore.save(match, people).catch((error: unknown) => {
        this.logger.error("Could not save the karuta records", error);
      });
    }

    const [playerA, playerB] = game.players;
    this.db
      .insert(gameResults)
      .values({
        id: game.id,
        roomId: game.roomId,
        kind: game.kind,
        playerAId: playerA.id,
        playerBId: playerB.id,
        winnerId: game.winnerId,
        endReason: game.endReason,
        playerAScore: playerA.score,
        playerBScore: playerB.score,
      })
      .then(() => {
        for (const listener of this.resultListeners) {
          listener(game.players.map(({ id }) => id));
        }
      })
      .catch((error: unknown) => {
        this.logger.error("Could not save the result of a game", error);
      });

    game.timer = setTimeout(() => {
      if (this.games.get(game.roomId) === game) this.games.delete(game.roomId);
    }, KEEP_FINISHED_MS);
  }

  private endByLeaving(game: Game, userId: number) {
    if (game.status === "invited") {
      this.cancel(game);
    } else if (game.status === "playing") {
      this.finish(game, game.players.find(({ id }) => id !== userId)!.id, true);
    }
  }

  private startTurn(game: Game): GameState {
    const { players, shiritori: state } = game;
    const player = players.find(({ id }) => id === state!.turnId)!;
    this.setClock(
      game,
      TURN_MS[player.level],
      () => this.missTurn(game, "timeout"),
      GRACE_MS,
    );
    if (this.social.isVirtualPartner(player.id)) {
      void this.playBotTurn(game, player);
    }
    return this.publish(game);
  }

  private missTurn(game: Game, reason: ShiritoriMiss) {
    if (game.status !== "playing" || !game.shiritori) return;
    loseLife({ players: game.players, state: game.shiritori }, reason);
    this.continueShiritori(game);
  }

  private continueShiritori(game: Game) {
    const result = getShiritoriResult({
      players: game.players,
      state: game.shiritori!,
    });
    if (result === null) this.startTurn(game);
    else this.finish(game, result);
  }

  private async playBotTurn(game: Game, bot: GamePlayer) {
    const { revision } = game;
    const dictionary = await this.dictionary.load().catch(() => null);
    // Publishing the turn counts as one change, anything more ended it.
    if (game.status !== "playing" || game.revision > revision + 1) return;
    const state = game.shiritori!;
    const noun = dictionary && thinkOfWord(state, bot.level, dictionary);
    const thinkMs =
      BOT_THINK_MIN_MS + Math.random() * (BOT_THINK_MAX_MS - BOT_THINK_MIN_MS);
    this.setBotTimer(game, noun ? thinkMs : BOT_GIVES_UP_MS, () => {
      if (!noun) {
        this.missTurn(game, "passed");
        return;
      }
      sayWord({ players: game.players, state }, bot.id, [noun.reading], {
        find: () => [noun],
      });
      this.continueShiritori(game);
    });
  }

  private startKaruta(game: Game): GameState {
    const { rows, records } = game.karutaDeal!;
    game.karuta = new KarutaPlay(
      startKaruta(game.players, rows, records),
      {
        setClock: (ms, onEnd, { hasGrace, isHidden } = {}) => {
          this.setClock(game, ms, onEnd, hasGrace ? GRACE_MS : 0);
          if (isHidden) {
            game.endsAt = null;
            game.turnMs = null;
          }
        },
        setBotTimer: (ms, act) => this.setBotTimer(game, ms, act),
        publish: () => this.publish(game),
        finish: (result) => this.finish(game, result),
      },
      this.getBot(game),
    );
    game.karuta.begin();
    return toState(game, null);
  }

  private startStones(game: Game): GameState {
    const bot = this.getBot(game);
    const invited = game.players.find(({ id }) => id !== game.invitedById)!;
    const data = this.stonesLibrary.loaded;
    const pack = this.stonesLibrary.drawPack(
      data,
      game.players.map(({ id }) => id).filter((id) => id !== bot?.id),
    );
    game.stones = new StonesPlay(
      startStones(
        game.players,
        bot ? game.invitedById : invited.id,
        data,
        pack,
      ),
      {
        setClock: (ms, onEnd, hasGrace) =>
          this.setClock(game, ms, onEnd, hasGrace ? GRACE_MS : 0),
        setBotTimer: (ms, act) => this.setBotTimer(game, ms, act),
        publish: () => this.publish(game),
        finish: (result) => this.finish(game, result),
      },
      bot,
    );
    game.stones.begin();
    return toState(game, null);
  }

  private startSearch(game: Game): GameState {
    this.setClock(
      game,
      ROUND_MS,
      () => void this.endSearch(game, game.hunt!.round),
      GRACE_MS,
    );
    const bot = this.getBot(game);
    const findMs = bot ? planBotFind() : null;
    if (bot && findMs !== null) {
      this.setBotTimer(game, findMs, () => this.finishRound(game, bot.id));
    } else if (bot) {
      // Someone who cannot find it is glad to try another one.
      voteToSkip(
        { players: game.players, state: game.hunt!, targets: game.targets },
        bot.id,
      );
    }
    return this.publish(game);
  }

  /** Time is up, but a photo that came in before still counts. */
  private async endSearch(game: Game, round: number) {
    await Promise.allSettled(game.photos.values());
    if (
      game.status === "playing" &&
      game.hunt?.round === round &&
      game.hunt.phase === "searching"
    ) {
      this.finishRound(game, null);
    }
  }

  private finishRound(game: Game, foundById: number | null) {
    const { players, targets } = game;
    const match = { players, targets, state: game.hunt! };
    endRound(match, foundById);
    this.setClock(game, REVEAL_MS, () => {
      const result = getHuntResult(match);
      if (result !== null) {
        this.finish(game, result);
        return;
      }
      startNextRound(match);
      this.startSearch(game);
    });
    this.publish(game);
  }

  private continueRally(game: Game): GameState {
    const { players } = game;
    const state = game.rally!;
    const { activeId, turn, phase, sentence } = state;
    const match = { players, state };
    const bot = this.getBot(game);
    const isBotUp = bot?.id === activeId;
    const { level } = players.find(({ id }) => id === activeId)!;

    if (phase === "reveal") {
      this.setClock(game, RALLY_REVEAL_MS, () => this.endReveal(game));
      if (bot) getReady(match, bot.id, turn);
    } else if (phase === "act") {
      const actMs = getActMs(level, state.hits);
      const answer = (arrows: RallyActRequest["arrows"], isTimeUp: boolean) => {
        if (act(match, activeId, { turn, arrows, isTimeUp })) {
          this.continueRally(game);
        }
      };
      this.setClock(game, actMs, () => answer([], true), GRACE_MS);
      if (isBotUp) {
        const { owned } = state.sides.find(
          ({ playerId }) => playerId === activeId,
        )!;
        const { arrows, ms } = planBotAct(sentence, level, owned, actMs);
        this.setBotTimer(game, ms, () => answer(arrows, false));
      }
    } else {
      this.setClock(
        game,
        ATTACH_MS,
        () => {
          hitAnything(match);
          this.continueRally(game);
        },
        GRACE_MS,
      );
      if (isBotUp) {
        const { ms, ...choice } = planBotHit(state);
        this.setBotTimer(game, ms, () => {
          if (hit(match, activeId, { turn, ...choice })) {
            this.continueRally(game);
          }
        });
      }
    }
    return this.publish(game);
  }

  private endReveal(game: Game) {
    const match = { players: game.players, state: game.rally! };
    const winnerId = getRallyResult(match);
    if (winnerId !== null) {
      this.finish(game, winnerId);
      return;
    }
    startNextPoint(match, this.getStarterId(game));
    this.continueRally(game);
  }
}
