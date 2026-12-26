import {
  type ChatMessage,
  type ChatReaction,
  type ChatRoomDetailResponse,
  type ChatRoomsResponse,
  type LeaderboardResponse,
  type LeaderboardScope,
  leaderboardScopeSchema,
  type LearnerProfileResponse,
  type LikeProfileRequest,
  likeProfileRequestSchema,
  type MatchPreviewResponse,
  type MatchRequest,
  type MatchOfferAnswer,
  matchOfferAnswerSchema,
  matchRequestSchema,
  type MatchStatusResponse,
  type ProfileLikes,
  type ReactToMessageRequest,
  reactToMessageRequestSchema,
  type SendChatMessageRequest,
  sendChatMessageRequestSchema,
  MAX_CHAT_IMAGE_BYTES,
  MAX_VOICE_BYTES,
  sendImageMessageFieldsSchema,
  sendVoiceMessageFieldsSchema,
  type StampBookResponse,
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
  ParseIntPipe,
  Post,
  Put,
  Query,
  StandardSchemaValidationPipe,
  StreamableFile,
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
import { SocialService } from "./social.service.js";
import { toUserId } from "./to-user-id.js";

@Controller("social")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class SocialController {
  constructor(private readonly socialService: SocialService) {}

  @Get("leaderboard")
  leaderboard(
    @CurrentUser() user: AccessTokenPayload,
    @Query("scope") rawScope?: string,
  ): Promise<LeaderboardResponse> {
    const parsed = leaderboardScopeSchema.safeParse(rawScope);
    const scope: LeaderboardScope = parsed.success ? parsed.data : "world";
    return this.socialService.getLeaderboard(user.sub, scope);
  }

  @Get("stamps")
  stamps(@CurrentUser() user: AccessTokenPayload): Promise<StampBookResponse> {
    return this.socialService.getStamps(user.sub);
  }

  @Get("users/:userId/profile")
  learnerProfile(
    @CurrentUser() user: AccessTokenPayload,
    @Param("userId") rawUserId: string,
  ): Promise<LearnerProfileResponse> {
    return this.socialService.getLearnerProfile(user.sub, toUserId(rawUserId));
  }

  @Put("users/:userId/like")
  likeProfile(
    @CurrentUser() user: AccessTokenPayload,
    @Param("userId") rawUserId: string,
    @Body({ schema: likeProfileRequestSchema }) body: LikeProfileRequest,
  ): Promise<ProfileLikes> {
    return this.socialService.likeProfile(
      user.sub,
      toUserId(rawUserId),
      body.liked,
    );
  }

  @Get("match")
  matchStatus(@CurrentUser() user: AccessTokenPayload): MatchStatusResponse {
    return this.socialService.getMatchStatus(user.sub);
  }

  @Post("match/preview")
  @HttpCode(HttpStatus.OK)
  previewMatch(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: matchRequestSchema }) body: MatchRequest,
  ): Promise<MatchPreviewResponse> {
    return this.socialService.previewMatch(user.sub, body);
  }

  @Post("match/join")
  @HttpCode(HttpStatus.OK)
  joinMatch(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: matchRequestSchema }) body: MatchRequest,
  ): Promise<MatchStatusResponse> {
    return this.socialService.joinMatch(user.sub, body);
  }

  @Post("match/offer")
  @HttpCode(HttpStatus.OK)
  answerOffer(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: matchOfferAnswerSchema }) body: MatchOfferAnswer,
  ): Promise<MatchStatusResponse> {
    return this.socialService.answerOffer(user.sub, body);
  }

  @Post("match/leave")
  @HttpCode(HttpStatus.OK)
  leaveMatch(@CurrentUser() user: AccessTokenPayload): MatchStatusResponse {
    return this.socialService.leaveMatch(user.sub);
  }

  @Get("rooms")
  rooms(@CurrentUser() user: AccessTokenPayload): Promise<ChatRoomsResponse> {
    return this.socialService.getRooms(user.sub);
  }

  @Get("rooms/:roomId")
  roomDetail(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
  ): Promise<ChatRoomDetailResponse> {
    return this.socialService.getRoomDetail(user.sub, roomId);
  }

  @Post("rooms/:roomId/messages")
  @HttpCode(HttpStatus.CREATED)
  sendMessage(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Body({ schema: sendChatMessageRequestSchema })
    body: SendChatMessageRequest,
  ): Promise<ChatMessage> {
    return this.socialService.sendMessage(user.sub, roomId, body);
  }

  @Post("rooms/:roomId/voice")
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor("audio", {
      limits: { fileSize: MAX_VOICE_BYTES, files: 1, fields: 3 },
    }),
  )
  sendVoiceMessage(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @UploadedFile() audio: { buffer: Buffer } | undefined,
    @Body({ schema: sendVoiceMessageFieldsSchema })
    {
      durationMs,
      levels,
      replyToMessageId,
    }: z.infer<typeof sendVoiceMessageFieldsSchema>,
  ): Promise<ChatMessage> {
    if (!audio) {
      throw new BadRequestException("A recording is required");
    }
    return this.socialService.sendVoiceMessage(
      user.sub,
      roomId,
      audio.buffer,
      { durationMs, levels },
      replyToMessageId,
    );
  }

  @Get("rooms/:roomId/messages/:messageId/voice")
  @Header("Cache-Control", "private, max-age=31536000, immutable")
  async voiceAudio(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Param("messageId", ParseIntPipe) messageId: number,
  ): Promise<StreamableFile> {
    const { mimeType, audio } = await this.socialService.getVoiceAudio(
      user.sub,
      roomId,
      messageId,
    );
    return new StreamableFile(audio, {
      type: mimeType,
      length: audio.length,
    });
  }

  @Post("rooms/:roomId/image")
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor("image", {
      limits: { fileSize: MAX_CHAT_IMAGE_BYTES, files: 1, fields: 1 },
    }),
  )
  sendImageMessage(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @UploadedFile() image: { buffer: Buffer } | undefined,
    @Body({ schema: sendImageMessageFieldsSchema })
    { replyToMessageId }: z.infer<typeof sendImageMessageFieldsSchema>,
  ): Promise<ChatMessage> {
    if (!image) {
      throw new BadRequestException("A photo is required");
    }
    return this.socialService.sendImageMessage(
      user.sub,
      roomId,
      image.buffer,
      replyToMessageId,
    );
  }

  @Get("rooms/:roomId/messages/:messageId/image")
  @Header("Cache-Control", "private, max-age=31536000, immutable")
  async photo(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Param("messageId", ParseIntPipe) messageId: number,
  ): Promise<StreamableFile> {
    const picture = await this.socialService.getPhoto(
      user.sub,
      roomId,
      messageId,
    );
    return new StreamableFile(picture, {
      type: "image/webp",
      length: picture.length,
    });
  }

  @Put("rooms/:roomId/messages/:messageId/reaction")
  reactToMessage(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
    @Param("messageId", ParseIntPipe) messageId: number,
    @Body({ schema: reactToMessageRequestSchema }) body: ReactToMessageRequest,
  ): Promise<ChatReaction[]> {
    return this.socialService.reactToMessage(
      user.sub,
      roomId,
      messageId,
      body.emoji,
    );
  }

  @Post("rooms/:roomId/read")
  @HttpCode(HttpStatus.OK)
  markRoomRead(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
  ) {
    return this.socialService.markRoomRead(user.sub, roomId);
  }

  @Post("rooms/:roomId/topic")
  @HttpCode(HttpStatus.OK)
  rotateTopic(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
  ) {
    return this.socialService.rotateTopic(user.sub, roomId);
  }

  @Post("rooms/:roomId/close")
  @HttpCode(HttpStatus.OK)
  closeRoom(
    @CurrentUser() user: AccessTokenPayload,
    @Param("roomId") roomId: string,
  ) {
    return this.socialService.closeRoom(user.sub, roomId);
  }
}
