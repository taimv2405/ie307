import { randomUUID } from "node:crypto";
import {
  type ActivityPhrase,
  type GameState,
  type KarutaCheckRequest,
  karutaCheckRequestSchema,
  type KarutaCheckResponse,
  type KarutaKeepRequest,
  karutaKeepRequestSchema,
  type KarutaReadyRequest,
  karutaReadyRequestSchema,
  type KarutaSendRequest,
  karutaSendRequestSchema,
  type KarutaTakeFields,
  karutaTakeFieldsSchema,
  type KarutaTouchRequest,
  karutaTouchRequestSchema,
  MAX_KARUTA_TAKE_BYTES,
} from "@ie307/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  StandardSchemaValidationPipe,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { CurrentUser } from "../../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../../common/guards/auth.guard.js";
import type { AccessTokenPayload } from "../../common/types/auth.types.js";
import { GamesService } from "../games.service.js";
import { NounDictionary } from "../noun-dictionary.js";
import { getClip, getStudyRow } from "./karuta.js";
import { KarutaStore } from "./karuta-store.js";
import { judgeHeard, trimTake } from "./karuta-voice.js";

@Controller("social/rooms/:roomId/game/karuta")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class KarutaController {
  constructor(
    private readonly games: GamesService,
    private readonly store: KarutaStore,
    private readonly dictionary: NounDictionary,
  ) {}

  @Post("ready")
  @HttpCode(HttpStatus.OK)
  async ready(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: karutaReadyRequestSchema }) body: KarutaReadyRequest,
  ): Promise<GameState> {
    const { game } = await this.games.playKaruta(user.sub, roomId, (karuta) =>
      karuta.ready(user.sub, body),
    );
    return game;
  }

  @Post("check")
  @HttpCode(HttpStatus.OK)
  async check(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: karutaCheckRequestSchema }) body: KarutaCheckRequest,
  ): Promise<KarutaCheckResponse> {
    return { verdict: await this.judge(user.sub, roomId, body) };
  }

  @Post("take")
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor("audio", {
      limits: { fileSize: MAX_KARUTA_TAKE_BYTES, files: 1, fields: 2 },
    }),
  )
  async take(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @UploadedFile() audio: { buffer: Buffer } | undefined,
    @Body({ schema: karutaTakeFieldsSchema }) body: KarutaTakeFields,
  ): Promise<KarutaCheckResponse> {
    if (!audio) throw new BadRequestException("A recording is required");
    const verdict = await this.judge(user.sub, roomId, body);
    if (verdict !== "fits") return { verdict };
    const { result } = await this.games.playKaruta(
      user.sub,
      roomId,
      (karuta) => {
        const row = getStudyRow(karuta.match, user.sub, body.pairId);
        const take = trimTake(audio.buffer, row.nounReading + row.particle);
        if (!take) throw new BadRequestException("This is not a WAV recording");
        if (take.verdict !== "fits") return take.verdict;
        karuta.addClip({
          id: randomUUID(),
          pairId: row.id,
          playerId: user.sub,
          audio: take.audio,
          speechMs: take.speechMs,
        });
        return take.verdict;
      },
    );
    return { verdict: result };
  }

  @Get("clips/:clipId")
  @Header("Cache-Control", "no-store")
  async clip(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Param("clipId") clipId: string,
  ): Promise<StreamableFile> {
    const { result } = await this.games.playKaruta(
      user.sub,
      roomId,
      ({ match }) => getClip(match, user.sub, clipId),
    );
    return new StreamableFile(result.audio, {
      type: "audio/wav",
      length: result.audio.length,
    });
  }

  @Post("touch")
  @HttpCode(HttpStatus.OK)
  async touch(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: karutaTouchRequestSchema }) body: KarutaTouchRequest,
  ): Promise<GameState> {
    const { game } = await this.games.playKaruta(user.sub, roomId, (karuta) =>
      karuta.touch(user.sub, body),
    );
    return game;
  }

  @Post("send")
  @HttpCode(HttpStatus.OK)
  async send(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: karutaSendRequestSchema }) body: KarutaSendRequest,
  ): Promise<GameState> {
    const { game } = await this.games.playKaruta(user.sub, roomId, (karuta) =>
      karuta.send(user.sub, body),
    );
    return game;
  }

  @Post("keep")
  @HttpCode(HttpStatus.OK)
  keep(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: karutaKeepRequestSchema }) body: KarutaKeepRequest,
  ): Promise<ActivityPhrase> {
    return this.store.keep(user.sub, body);
  }

  private async judge(
    userId: number,
    roomId: string,
    { pairId, heard }: KarutaCheckRequest,
  ) {
    const { result: row } = await this.games.playKaruta(
      userId,
      roomId,
      ({ match }) => getStudyRow(match, userId, pairId),
    );
    const dictionary = await this.dictionary.load();
    return judgeHeard(heard, row, (text) => dictionary.find(text));
  }
}
