import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { SocialModule } from "../social/social.module.js";
import { GamesController } from "./games.controller.js";
import { GamesService } from "./games.service.js";
import { NounDictionary } from "./noun-dictionary.js";
import { ObjectDetector } from "./object-detector.js";
import { StonesLibrary } from "./stones/stones-library.js";
import { StonesController } from "./stones/stones.controller.js";

@Module({
  imports: [NotificationsModule, SocialModule],
  controllers: [GamesController, StonesController],
  providers: [GamesService, NounDictionary, ObjectDetector, StonesLibrary],
  exports: [GamesService],
})
export class GamesModule {}
