import {
  type ChatMessage,
  type ChatReaction,
  type ChatRoomDetailResponse,
  type ChatRoomsResponse,
  type LeaderboardResponse,
  type LeaderboardScope,
  leaderboardScopeSchema,
  type LearnerProfileResponse,
  type MatchPeopleResponse,
  type MatchPreviewResponse,
  type MatchRequest,
  matchRequestSchema,
  type MatchStatusResponse,
  type ReactToMessageRequest,
  reactToMessageRequestSchema,
  type SendChatMessageRequest,
  sendChatMessageRequestSchema,
} from "@ie307/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { SocialService } from "./social.service.js";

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

  @Get("users/:userId/profile")
  learnerProfile(
    @Param("userId") rawUserId: string,
  ): Promise<LearnerProfileResponse> {
    const userId = Number(rawUserId);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new BadRequestException("Invalid user id");
    }
    return this.socialService.getLearnerProfile(userId);
  }

  @Get("match")
  matchStatus(@CurrentUser() user: AccessTokenPayload): MatchStatusResponse {
    return this.socialService.getMatchStatus(user.sub);
  }

  @Get("match/people")
  matchPeople(
    @CurrentUser() user: AccessTokenPayload,
  ): Promise<MatchPeopleResponse> {
    return this.socialService.getMatchPeople(user.sub);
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
