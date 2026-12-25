import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { SocialModule } from "../social/social.module.js";
import { MaryController, MaryGamesController } from "./mary.controller.js";
import { MaryService } from "./mary.service.js";

@Module({
  imports: [NotificationsModule, SocialModule],
  controllers: [MaryGamesController, MaryController],
  providers: [MaryService],
})
export class MaryModule {}
