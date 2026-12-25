import {
  type AnswerMaryInviteRequest,
  answerMaryInviteRequestSchema,
  type InviteToMaryRequest,
  inviteToMaryRequestSchema,
  type MaryGamesResponse,
  type MaryHauntingRequest,
  maryHauntingRequestSchema,
  type MaryLineResponse,
  type MaryLookRequest,
  maryLookRequestSchema,
  type MaryPlaceRequest,
  maryPlaceRequestSchema,
  type MaryRoundRequest,
  maryRoundRequestSchema,
  type MarySeenRequest,
  marySeenRequestSchema,
  type MaryState,
  type MaryWhisperFields,
  maryWhisperFieldsSchema,
  MAX_WHISPER_BYTES,
  type RoomMaryResponse,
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
  Put,
  StandardSchemaValidationPipe,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { MaryService } from "./mary.service.js";

@Controller("social/mary")
@UseGuards(AuthGuard)
export class MaryGamesController {
  constructor(private readonly mary: MaryService) {}

  @Get()
  games(@CurrentUser() user: AccessTokenPayload): Promise<MaryGamesResponse> {
    return this.mary.getMyGames(user.sub);
  }
}

@Controller("social/rooms/:roomId/mary")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class MaryController {
  constructor(private readonly mary: MaryService) {}

  @Get()
  game(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
  ): Promise<RoomMaryResponse> {
    return this.mary.getRoomGame(user.sub, roomId);
  }

  @Post("invite")
  @HttpCode(HttpStatus.OK)
  invite(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: inviteToMaryRequestSchema }) body: InviteToMaryRequest,
  ): Promise<MaryState> {
    return this.mary.invite(user.sub, roomId, body);
  }

  @Post("answer")
  @HttpCode(HttpStatus.OK)
  answer(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: answerMaryInviteRequestSchema })
    body: AnswerMaryInviteRequest,
  ): Promise<MaryState> {
    return this.mary.answerInvite(user.sub, roomId, body);
  }

  @Post("leave")
  @HttpCode(HttpStatus.OK)
  leave(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
  ): Promise<MaryState> {
    return this.mary.leave(user.sub, roomId);
  }

  @Put("haunting")
  haunting(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: maryHauntingRequestSchema }) body: MaryHauntingRequest,
  ): Promise<MaryState> {
    return this.mary.chooseHaunting(user.sub, roomId, body.haunting);
  }

  @Post("place")
  @HttpCode(HttpStatus.OK)
  place(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: maryPlaceRequestSchema }) body: MaryPlaceRequest,
  ): Promise<MaryState> {
    return this.mary.place(user.sub, roomId, body);
  }

  @Post("whisper")
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor("audio", {
      limits: { fileSize: MAX_WHISPER_BYTES, files: 1, fields: 5 },
    }),
  )
  whisper(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @UploadedFile() audio: { buffer: Buffer } | undefined,
    @Body({ schema: maryWhisperFieldsSchema }) body: MaryWhisperFields,
  ): Promise<MaryState> {
    if (!audio) throw new BadRequestException("A recording is required");
    return this.mary.whisper(user.sub, roomId, body, audio.buffer);
  }

  @Post("listen")
  @HttpCode(HttpStatus.OK)
  listen(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: maryRoundRequestSchema }) body: MaryRoundRequest,
  ): Promise<MaryState> {
    return this.mary.listen(user.sub, roomId, body);
  }

  @Post("guess")
  @HttpCode(HttpStatus.OK)
  guess(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: maryPlaceRequestSchema }) body: MaryPlaceRequest,
  ): Promise<MaryState> {
    return this.mary.guess(user.sub, roomId, body);
  }

  @Post("look/open")
  @HttpCode(HttpStatus.OK)
  openLook(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: maryRoundRequestSchema }) body: MaryRoundRequest,
  ): Promise<MaryState> {
    return this.mary.turnAround(user.sub, roomId, body);
  }

  @Post("look/close")
  @HttpCode(HttpStatus.OK)
  closeLook(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: maryLookRequestSchema }) body: MaryLookRequest,
  ): Promise<MaryState> {
    return this.mary.finishLook(user.sub, roomId, body);
  }

  @Post("seen")
  @HttpCode(HttpStatus.OK)
  seen(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: marySeenRequestSchema }) body: MarySeenRequest,
  ): Promise<MaryState> {
    return this.mary.markSeen(user.sub, roomId, body);
  }

  @Get(":gameId/calls/:round/line")
  line(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Param({ schema: maryRoundRequestSchema }) at: MaryRoundRequest,
  ): Promise<MaryLineResponse> {
    return this.mary.getLine(user.sub, roomId, at);
  }

  @Get(":gameId/calls/:round/recording")
  @Header("Cache-Control", "no-store")
  async recording(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Param({ schema: maryRoundRequestSchema }) at: MaryRoundRequest,
  ): Promise<StreamableFile> {
    const { mimeType, audio } = await this.mary.getRecording(
      user.sub,
      roomId,
      at,
    );
    return new StreamableFile(audio, { type: mimeType, length: audio.length });
  }

  @Get(":gameId/calls/:round/background")
  @Header("Cache-Control", "no-store")
  async background(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Param({ schema: maryRoundRequestSchema }) at: MaryRoundRequest,
  ): Promise<StreamableFile> {
    const audio = await this.mary.getBackground(user.sub, roomId, at);
    return new StreamableFile(audio, {
      type: "audio/mp4",
      length: audio.length,
    });
  }
}
