import { Module } from "@nestjs/common";
import { SocialController } from "./social.controller.js";
import { SocialService } from "./social.service.js";
import { SocialRealtimeHub } from "./ws-hub.js";

@Module({
  controllers: [SocialController],
  providers: [SocialRealtimeHub, SocialService],
  exports: [SocialRealtimeHub],
})
export class SocialModule {}
