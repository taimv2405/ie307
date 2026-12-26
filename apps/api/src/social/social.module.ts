import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { FriendsController } from "./friends.controller.js";
import { FriendsService } from "./friends.service.js";
import { SocialController } from "./social.controller.js";
import { SocialService } from "./social.service.js";
import { SocialRealtimeHub } from "./ws-hub.js";

@Module({
  imports: [NotificationsModule],
  controllers: [SocialController, FriendsController],
  providers: [SocialRealtimeHub, SocialService, FriendsService],
  exports: [SocialRealtimeHub, SocialService],
})
export class SocialModule {}
