import { Module } from "@nestjs/common";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { SocialModule } from "../social/social.module.js";
import { GamesController } from "./games.controller.js";
import { GamesService } from "./games.service.js";
import { KarutaController } from "./karuta/karuta.controller.js";
import { KarutaLibrary } from "./karuta/karuta-library.js";
import { KarutaStore } from "./karuta/karuta-store.js";
import { NounDictionary } from "./noun-dictionary.js";
import { ObjectDetector } from "./object-detector.js";
import { StonesLibrary } from "./stones/stones-library.js";
import { StonesController } from "./stones/stones.controller.js";

@Module({
  imports: [NotificationsModule, SocialModule],
  controllers: [GamesController, KarutaController, StonesController],
  providers: [
    GamesService,
    KarutaLibrary,
    KarutaStore,
    NounDictionary,
    ObjectDetector,
    StonesLibrary,
  ],
  exports: [GamesService],
})
export class GamesModule {}
