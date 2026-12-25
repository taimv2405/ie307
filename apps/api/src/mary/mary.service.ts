import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import {
  type AnswerMaryInviteRequest,
  getMaryLine,
  type InviteToMaryRequest,
  judgeWhisper,
  MARY_HAUNTINGS,
  type MaryGamesResponse,
  type MaryHaunting,
  type MaryLineResponse,
  type MaryLookRequest,
  type MaryPlaceId,
  type MaryPlaceRequest,
  type MaryRoundRequest,
  type MarySeenRequest,
  type MaryState,
  type MaryWhisperFields,
  MAX_WHISPER_MS,
  type RoomMaryResponse,
} from "@ie307/contracts";
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import { and, desc, eq, inArray, ne, or } from "drizzle-orm";
import type { Database } from "../db/relations.js";
import {
  chatRooms,
  gameResults,
  maryGames,
  maryRecordings,
  users,
} from "../db/schema.js";
import { PushService } from "../notifications/push.service.js";
import { SocialService } from "../social/social.service.js";
import { SocialRealtimeHub } from "../social/ws-hub.js";
import { getAlerts, type MaryMoment, toAlertContent } from "./mary-alerts.js";
import { chooseBotHaunting, planBots, runBots } from "./mary-bot.js";
import {
  answerCall,
  cancelMatch,
  closeLook,
  createMatch,
  type Dice,
  getCall,
  getOpenCall,
  getSide,
  getWakeAt,
  leaveMatch,
  listenToCall,
  markSeen,
  type MaryCall,
  type MaryMatch,
  openLook,
  placeCall,
  settleDeadlines,
  startMatch,
} from "./mary-match.js";
import { toMaryState } from "./mary-state.js";
import { readWhisperAudio } from "./whisper-audio.js";

type MaryRow = typeof maryGames.$inferSelect;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Move = (match: MaryMatch, dice: Dice, tx: Transaction) => unknown;
type Recording = { mimeType: string; audio: Buffer };

const RETRY_MS = 5_000;
const WHISPER_SLACK_MS = 500;
const CLOSED = "This is not possible at this point of the game";

function settle(match: MaryMatch, dice: Dice): boolean {
  let hasChanged = false;
  let isMoving = true;
  while (isMoving) {
    isMoving = settleDeadlines(match, dice);
    isMoving = runBots(match, dice) || isMoving;
    hasChanged ||= isMoving;
  }
  planBots(match, dice);
  return hasChanged;
}

function demand(isAllowed: boolean) {
  if (!isAllowed) throw new ConflictException(CLOSED);
}

@Injectable()
export class MaryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MaryService.name);
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private isStopped = false;

  constructor(
    @InjectDrizzle() private readonly db: Database,
    private readonly hub: SocialRealtimeHub,
    private readonly social: SocialService,
    private readonly push: PushService,
  ) {}

  async onModuleInit() {
    this.social.onRoomClosed((roomId, closedById) => {
      this.leaveOpenGame(closedById, roomId).catch((error: unknown) => {
        this.logger.error("Could not end the game of a closed chat", error);
      });
    });
    try {
      const open = await this.db
        .select()
        .from(maryGames)
        .where(inArray(maryGames.status, ["invited", "playing"]));
      for (const row of open) this.schedule(row);
    } catch (error) {
      this.logger.error("Could not take up the running games", error);
    }
  }

  onModuleDestroy() {
    this.isStopped = true;
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
  }

  async getMyGames(userId: number): Promise<MaryGamesResponse> {
    const rows = await this.db
      .select()
      .from(maryGames)
      .where(
        and(
          or(eq(maryGames.playerAId, userId), eq(maryGames.playerBId, userId)),
          inArray(maryGames.status, ["invited", "playing"]),
        ),
      );
    const games = [];
    for (const row of rows) {
      const current = await this.refresh(row);
      if (current.status !== "cancelled") {
        games.push(toMaryState(current, userId, Date.now()));
      }
    }
    return { games };
  }

  async getRoomGame(userId: number, roomId: string): Promise<RoomMaryResponse> {
    await this.social.assertRoomMember(userId, roomId);
    const row = await this.findLatest(roomId);
    if (!row) return { game: null };
    const current = await this.refresh(row);
    return {
      game:
        current.status === "cancelled"
          ? null
          : toMaryState(current, userId, Date.now()),
    };
  }

  async invite(
    userId: number,
    roomId: string,
    { pace, haunting }: InviteToMaryRequest,
  ): Promise<MaryState> {
    const [player, partner] = await this.social.getRoomPlayers(userId, roomId);
    const open = await this.findLatest(roomId);
    if (open) await this.refresh(open);
    const isBot = this.social.isVirtualPartner(partner.id);

    const { created, replaced, accepted } = await this.db.transaction(
      async (tx) => {
        await tx
          .select({ id: chatRooms.id })
          .from(chatRooms)
          .where(eq(chatRooms.id, roomId))
          .for("no key update");
        const [current] = await tx
          .select()
          .from(maryGames)
          .where(
            and(
              eq(maryGames.roomId, roomId),
              inArray(maryGames.status, ["invited", "playing"]),
            ),
          )
          .for("update");
        if (current?.status === "playing") {
          throw new ConflictException("A game is already being played here");
        }
        if (
          current &&
          current.invitedById === partner.id &&
          current.match.pace === pace
        ) {
          return { accepted: current, created: null, replaced: null };
        }
        let replaced: MaryRow | null = null;
        if (current) {
          cancelMatch(current.match);
          replaced = await this.save(tx, current);
        }
        const dice = this.getDice();
        const match = createMatch(
          pace,
          [
            { id: player.id, level: player.level, isBot: false, haunting },
            {
              id: partner.id,
              level: partner.level,
              isBot,
              haunting: isBot ? chooseBotHaunting(dice.random) : "ghost",
            },
          ],
          dice,
        );
        planBots(match, dice);
        const [created] = await tx
          .insert(maryGames)
          .values({
            id: randomUUID(),
            roomId,
            playerAId: player.id,
            playerBId: partner.id,
            invitedById: userId,
            status: match.status,
            revision: 1,
            match,
          })
          .returning();
        return { created, replaced, accepted: null };
      },
    );

    if (accepted) {
      return this.answerInvite(userId, roomId, { accept: true, haunting });
    }
    if (replaced) this.announce(replaced);
    this.announce(created);
    if (!isBot && !this.hub.isUserLooking(partner.id)) {
      void this.push.send(partner.id, {
        title: player.name,
        body: {
          en: "Dares you to play Mary is calling",
          vi: "Rủ bạn chơi Mary đang tới",
        },
        roomId,
      });
    }
    return toMaryState(created, userId, Date.now());
  }

  answerInvite(
    userId: number,
    roomId: string,
    answer: AnswerMaryInviteRequest,
  ): Promise<MaryState> {
    return this.moveInRoom(userId, roomId, (match, dice, _tx, row) => {
      if (match.status !== "invited") {
        throw new ConflictException("The invitation is no longer open");
      }
      if (!answer.accept || row.invitedById === userId) {
        cancelMatch(match);
        return;
      }
      getSide(match, userId).haunting = answer.haunting;
      startMatch(match, dice);
    });
  }

  leave(userId: number, roomId: string): Promise<MaryState> {
    return this.moveInRoom(userId, roomId, (match) => {
      demand(leaveMatch(match, userId));
    });
  }

  chooseHaunting(
    userId: number,
    roomId: string,
    haunting: MaryHaunting,
  ): Promise<MaryState> {
    return this.moveInRoom(userId, roomId, (match) => {
      demand(match.status === "playing");
      getSide(match, userId).haunting = haunting;
    });
  }

  place(
    userId: number,
    roomId: string,
    { placeId, ...at }: MaryPlaceRequest,
  ): Promise<MaryState> {
    return this.moveInRoom(
      userId,
      roomId,
      (match, dice) => demand(placeCall(match, userId, placeId, false, dice)),
      at,
    );
  }

  async whisper(
    userId: number,
    roomId: string,
    { placeId, heard, durationMs, ...at }: MaryWhisperFields,
    audio: Buffer,
  ): Promise<MaryState> {
    const whisper = readWhisperAudio(audio);
    if (!whisper) {
      throw new BadRequestException("This recording format is not supported");
    }
    if (
      (whisper.durationMs ?? durationMs) >
      MAX_WHISPER_MS + WHISPER_SLACK_MS
    ) {
      throw new BadRequestException("The recording is too long");
    }
    if (
      !MARY_HAUNTINGS.some(
        (haunting) => judgeWhisper(heard, placeId, haunting) === "fits",
      )
    ) {
      throw new BadRequestException("The recording does not fit the line");
    }
    return this.moveInRoom(
      userId,
      roomId,
      async (match, dice, tx, row) => {
        demand(placeCall(match, userId, placeId, true, dice));
        await tx.insert(maryRecordings).values({
          gameId: row.id,
          round: at.round,
          receiverId: row.playerAId === userId ? row.playerBId : row.playerAId,
          mimeType: whisper.mimeType,
          audio,
        });
      },
      at,
    );
  }

  listen(
    userId: number,
    roomId: string,
    at: MaryRoundRequest,
  ): Promise<MaryState> {
    return this.moveInRoom(
      userId,
      roomId,
      (match) => demand(listenToCall(match, userId)),
      at,
    );
  }

  guess(
    userId: number,
    roomId: string,
    { placeId, ...at }: MaryPlaceRequest,
  ): Promise<MaryState> {
    return this.moveInRoom(
      userId,
      roomId,
      (match, dice) => demand(answerCall(match, userId, placeId, dice)),
      at,
    );
  }

  turnAround(
    userId: number,
    roomId: string,
    at: MaryRoundRequest,
  ): Promise<MaryState> {
    return this.moveInRoom(
      userId,
      roomId,
      (match, dice) => demand(openLook(match, userId, dice)),
      at,
    );
  }

  finishLook(
    userId: number,
    roomId: string,
    { heading, ...at }: MaryLookRequest,
  ): Promise<MaryState> {
    return this.moveInRoom(
      userId,
      roomId,
      (match, dice) => demand(closeLook(match, userId, heading, dice)),
      at,
    );
  }

  markSeen(
    userId: number,
    roomId: string,
    { gameId, ...seen }: MarySeenRequest,
  ): Promise<MaryState> {
    return this.moveInRoom(
      userId,
      roomId,
      (match, dice) => demand(markSeen(match, userId, seen, dice)),
      { gameId },
    );
  }

  async getLine(
    userId: number,
    roomId: string,
    at: MaryRoundRequest,
  ): Promise<MaryLineResponse> {
    const { match } = await this.getRunningGame(userId, roomId, at.gameId);
    const call = getOpenCall(match, userId);
    if (!call || call.round !== at.round || call.isRecording) {
      throw new ConflictException(CLOSED);
    }
    const { text, reading } = getMaryLine(
      getSide(match, userId).haunting,
      call.placeId,
    );
    return { text, reading };
  }

  async getRecording(
    userId: number,
    roomId: string,
    at: MaryRoundRequest,
  ): Promise<Recording> {
    await this.getReceivedCall(userId, roomId, at);
    const [recording] = await this.db
      .select({
        mimeType: maryRecordings.mimeType,
        audio: maryRecordings.audio,
      })
      .from(maryRecordings)
      .where(
        and(
          eq(maryRecordings.gameId, at.gameId),
          eq(maryRecordings.round, at.round),
          eq(maryRecordings.receiverId, userId),
        ),
      );
    if (!recording) throw new NotFoundException("Recording not found");
    return recording;
  }

  async getBackground(
    userId: number,
    roomId: string,
    at: MaryRoundRequest,
  ): Promise<Buffer> {
    const { placeId } = await this.getReceivedCall(userId, roomId, at);
    return this.readBackground(placeId);
  }

  private readBackground(placeId: MaryPlaceId): Promise<Buffer> {
    return readFile(new URL(`./backgrounds/${placeId}.m4a`, import.meta.url));
  }

  private async getReceivedCall(
    userId: number,
    roomId: string,
    { gameId, round }: MaryRoundRequest,
  ): Promise<MaryCall> {
    const { match } = await this.getRunningGame(userId, roomId, gameId);
    const call = getCall(getSide(match, userId), round);
    if (!call || (round === match.round && match.phase === "placing")) {
      throw new NotFoundException("There is no such call");
    }
    return call;
  }

  private async getRunningGame(
    userId: number,
    roomId: string,
    gameId: string,
  ): Promise<MaryRow> {
    await this.social.assertRoomMember(userId, roomId);
    const [row] = await this.db
      .select()
      .from(maryGames)
      .where(and(eq(maryGames.id, gameId), eq(maryGames.roomId, roomId)));
    const current = row && (await this.refresh(row));
    if (current?.status !== "playing") {
      throw new NotFoundException("There is no such game in this chat");
    }
    return current;
  }

  private async findLatest(roomId: string): Promise<MaryRow | undefined> {
    const [row] = await this.db
      .select()
      .from(maryGames)
      .where(
        and(eq(maryGames.roomId, roomId), ne(maryGames.status, "cancelled")),
      )
      .orderBy(desc(maryGames.createdAt))
      .limit(1);
    return row;
  }

  private async refresh(row: MaryRow): Promise<MaryRow> {
    const wakeAt = getWakeAt(row.match);
    return wakeAt !== null && Date.now() >= wakeAt
      ? this.move(row.id, () => undefined)
      : row;
  }

  private async leaveOpenGame(userId: number, roomId: string) {
    const row = await this.findLatest(roomId);
    if (row?.status === "invited" || row?.status === "playing") {
      await this.move(row.id, (match) => leaveMatch(match, userId));
    }
  }

  private async moveInRoom(
    userId: number,
    roomId: string,
    act: (
      match: MaryMatch,
      dice: Dice,
      tx: Transaction,
      row: MaryRow,
    ) => unknown,
    at?: { gameId: string; round?: number },
  ): Promise<MaryState> {
    await this.social.assertRoomMember(userId, roomId);
    const row = await this.findLatest(roomId);
    if (!row || (at && at.gameId !== row.id)) {
      throw new NotFoundException("There is no such game in this chat");
    }
    const next = await this.move(row.id, (match, dice, tx) => {
      demand(at?.round === undefined || at.round === match.round);
      return act(match, dice, tx, row);
    });
    return toMaryState(next, userId, Date.now());
  }

  private async move(gameId: string, act: Move): Promise<MaryRow> {
    const { before, after, problem, hasChanged } = await this.db.transaction(
      async (tx) => {
        const [row] = await tx
          .select()
          .from(maryGames)
          .where(eq(maryGames.id, gameId))
          .for("update");
        if (!row) throw new NotFoundException("The game is gone");
        const { match } = row;
        const before: MaryMoment = {
          status: match.status,
          phase: match.phase,
          round: match.round,
        };
        const saved = JSON.stringify(match);
        const dice = this.getDice();
        settle(match, dice);

        let problem: Error | null = null;
        try {
          await act(match, dice, tx);
          settle(match, dice);
        } catch (error) {
          if (!(error instanceof ConflictException)) throw error;
          problem = error;
        }
        const hasChanged = JSON.stringify(match) !== saved;
        return {
          before,
          after: hasChanged ? await this.save(tx, row) : row,
          problem,
          hasChanged,
        };
      },
    );
    if (hasChanged) {
      this.announce(after);
      void this.alert(before, after);
    } else {
      this.schedule(after);
    }
    if (problem) throw problem;
    return after;
  }

  private async save(tx: Transaction, row: MaryRow): Promise<MaryRow> {
    const { match } = row;
    const [saved] = await tx
      .update(maryGames)
      .set({
        match,
        status: match.status,
        revision: row.revision + 1,
        updatedAt: new Date(),
      })
      .where(eq(maryGames.id, row.id))
      .returning();
    if (row.status === "playing" && match.status === "finished") {
      const [playerA, playerB] = match.sides;
      await tx.insert(gameResults).values({
        id: row.id,
        roomId: row.roomId,
        kind: "mary",
        playerAId: playerA.playerId,
        playerBId: playerB.playerId,
        winnerId: match.winnerId,
        endReason:
          match.endReason === "left"
            ? "left"
            : match.winnerId === null
              ? "draw"
              : "won",
        playerAScore: playerA.score,
        playerBScore: playerB.score,
      });
      await tx.delete(maryRecordings).where(eq(maryRecordings.gameId, row.id));
    }
    return saved;
  }

  private getDice(): Dice {
    return { now: Date.now(), random: Math.random };
  }

  private announce(row: MaryRow) {
    this.schedule(row);
    const now = Date.now();
    for (const { playerId } of row.match.sides) {
      this.hub.sendToUser(playerId, {
        type: "mary",
        roomId: row.roomId,
        game: toMaryState(row, playerId, now),
      });
    }
  }

  private async alert(before: MaryMoment, { roomId, match }: MaryRow) {
    const alerts = getAlerts(before, match).filter(
      ({ side }) => !side.isBot && !this.hub.isUserLooking(side.playerId),
    );
    if (alerts.length === 0) return;
    try {
      const names = await this.db
        .select({ id: users.id, name: users.name })
        .from(users)
        .where(
          inArray(
            users.id,
            match.sides.map(({ playerId }) => playerId),
          ),
        );
      for (const { side, kind } of alerts) {
        const partner = names.find(({ id }) => id !== side.playerId);
        await this.push.send(
          side.playerId,
          toAlertContent(kind, side, partner?.name ?? "Mary", roomId),
        );
      }
    } catch (error) {
      this.logger.warn(`Could not tell about a game: ${String(error)}`);
    }
  }

  private schedule({ id, match }: MaryRow) {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    const wakeAt = getWakeAt(match);
    if (wakeAt !== null) this.wakeIn(id, Math.max(0, wakeAt - Date.now()));
  }

  private wakeIn(gameId: string, ms: number) {
    if (this.isStopped) return;
    const timer = setTimeout(() => {
      this.timers.delete(gameId);
      this.move(gameId, () => undefined).catch((error: unknown) => {
        if (this.isStopped || error instanceof NotFoundException) return;
        this.logger.error("Could not go on with a game", error);
        this.wakeIn(gameId, RETRY_MS);
      });
    }, ms);
    this.timers.set(gameId, timer);
  }
}
