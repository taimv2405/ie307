import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { AiPartnerService } from "./ai-partner.service.js";
import { FriendsController } from "./friends.controller.js";
import { FriendsService } from "./friends.service.js";
import { SafetyController } from "./safety.controller.js";
import { SafetyService } from "./safety.service.js";
import { SocialController } from "./social.controller.js";
import { SocialService } from "./social.service.js";
import { SocialRealtimeHub } from "./ws-hub.js";

@Module({
  imports: [NotificationsModule],
  controllers: [SocialController, FriendsController, SafetyController],
  providers: [
    AiPartnerService,
    SocialRealtimeHub,
    SocialService,
    FriendsService,
    SafetyService,
  ],
  exports: [SocialRealtimeHub, SocialService],
})
export class SocialModule {}
