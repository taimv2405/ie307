import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { SocialController } from "./social.controller.js";
import { SocialService } from "./social.service.js";
import { SocialRealtimeHub } from "./ws-hub.js";

@Module({
  imports: [NotificationsModule],
  controllers: [SocialController],
  providers: [SocialRealtimeHub, SocialService],
  exports: [SocialRealtimeHub, SocialService],
})
export class SocialModule {}
