import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { SocialModule } from "../social/social.module.js";
import { GamesController } from "./games.controller.js";
import { GamesService } from "./games.service.js";
import { NounDictionary } from "./noun-dictionary.js";
import { ObjectDetector } from "./object-detector.js";

@Module({
  imports: [NotificationsModule, SocialModule],
  controllers: [GamesController],
  providers: [GamesService, NounDictionary, ObjectDetector],
  exports: [GamesService],
})
export class GamesModule {}
