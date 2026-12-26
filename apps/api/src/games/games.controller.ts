import {
  type AnswerGameInviteRequest,
  answerGameInviteRequestSchema,
  type GameState,
  huntPhotoFieldsSchema,
  type HuntPhotoResponse,
  type InviteToGameRequest,
  inviteToGameRequestSchema,
  type RallyActRequest,
  rallyActRequestSchema,
  type RallyHitRequest,
  rallyHitRequestSchema,
  type RallyNextRequest,
  rallyNextRequestSchema,
  type RoomGamesResponse,
  type SayWordRequest,
  sayWordRequestSchema,
  type SayWordResponse,
  type ShiritoriHintResponse,
} from "@ie307/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  StandardSchemaValidationPipe,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import type { z } from "zod";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { GamesService } from "./games.service.js";

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

@Controller("social/rooms/:roomId/game")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Get()
  roomGames(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
  ): Promise<RoomGamesResponse> {
    return this.gamesService.getRoomGames(user.sub, roomId);
  }

  @Post("invite")
  @HttpCode(HttpStatus.OK)
  invite(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: inviteToGameRequestSchema }) body: InviteToGameRequest,
  ): Promise<GameState> {
    return this.gamesService.invite(user.sub, roomId, body.kind);
  }

  @Post("answer")
  @HttpCode(HttpStatus.OK)
  answer(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: answerGameInviteRequestSchema })
    body: AnswerGameInviteRequest,
  ): Promise<GameState> {
    return this.gamesService.answerInvite(user.sub, roomId, body.accept);
  }

  @Post("leave")
  @HttpCode(HttpStatus.OK)
  leave(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
  ): Promise<GameState> {
    return this.gamesService.leave(user.sub, roomId);
  }

  @Post("skip")
  @HttpCode(HttpStatus.OK)
  skip(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
  ): Promise<GameState> {
    return this.gamesService.skip(user.sub, roomId);
  }

  @Post("word")
  @HttpCode(HttpStatus.OK)
  sayWord(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: sayWordRequestSchema }) body: SayWordRequest,
  ): Promise<SayWordResponse> {
    return this.gamesService.say(user.sub, roomId, body.candidates);
  }

  @Post("hint")
  @HttpCode(HttpStatus.OK)
  hint(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
  ): Promise<ShiritoriHintResponse> {
    return this.gamesService.getHint(user.sub, roomId);
  }

  @Post("rally/act")
  @HttpCode(HttpStatus.OK)
  actInRally(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: rallyActRequestSchema }) body: RallyActRequest,
  ): Promise<GameState> {
    return this.gamesService.actInRally(user.sub, roomId, body);
  }

  @Post("rally/hit")
  @HttpCode(HttpStatus.OK)
  hitInRally(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: rallyHitRequestSchema }) body: RallyHitRequest,
  ): Promise<GameState> {
    return this.gamesService.hitInRally(user.sub, roomId, body);
  }

  @Post("rally/next")
  @HttpCode(HttpStatus.OK)
  nextInRally(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: rallyNextRequestSchema }) body: RallyNextRequest,
  ): Promise<GameState> {
    return this.gamesService.nextInRally(user.sub, roomId, body.turn);
  }

  @Post("photo")
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor("photo", {
      limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 1 },
    }),
  )
  checkPhoto(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @UploadedFile() photo: { buffer: Buffer } | undefined,
    @Body({ schema: huntPhotoFieldsSchema })
    { round }: z.infer<typeof huntPhotoFieldsSchema>,
  ): Promise<HuntPhotoResponse> {
    if (!photo) throw new BadRequestException("A photo is required");
    return this.gamesService.checkPhoto(user.sub, roomId, round, photo.buffer);
  }
}
