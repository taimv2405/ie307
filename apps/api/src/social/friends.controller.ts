import type {
  ChatRoomSummary,
  FriendshipResponse,
  FriendsResponse,
} from "@ie307/contracts";
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { FriendsService } from "./friends.service.js";
import { toUserId } from "./to-user-id.js";

@Controller("social/friends")
@UseGuards(AuthGuard)
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}

  @Get()
  friends(@CurrentUser() user: AccessTokenPayload): Promise<FriendsResponse> {
    return this.friendsService.getFriends(user.sub);
  }

  @Put(":userId")
  addFriend(
    @CurrentUser() user: AccessTokenPayload,
    @Param("userId") rawUserId: string,
  ): Promise<FriendshipResponse> {
    return this.friendsService.addFriend(user.sub, toUserId(rawUserId));
  }

  @Delete(":userId")
  removeFriend(
    @CurrentUser() user: AccessTokenPayload,
    @Param("userId") rawUserId: string,
  ): Promise<FriendshipResponse> {
    return this.friendsService.removeFriend(user.sub, toUserId(rawUserId));
  }

  @Post(":userId/chat")
  @HttpCode(HttpStatus.OK)
  openChat(
    @CurrentUser() user: AccessTokenPayload,
    @Param("userId") rawUserId: string,
  ): Promise<ChatRoomSummary> {
    return this.friendsService.openChat(user.sub, toUserId(rawUserId));
  }
}
