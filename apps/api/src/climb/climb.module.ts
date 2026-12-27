import { Module } from "@nestjs/common";
import { ExamModule } from "../exam/exam.module.js";
import { GamesModule } from "../games/games.module.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { SocialModule } from "../social/social.module.js";
import { ClimbController } from "./climb.controller.js";
import { ClimbService } from "./climb.service.js";
import { TestAccountService } from "./test-account.service.js";

@Module({
  imports: [ExamModule, GamesModule, NotificationsModule, SocialModule],
  controllers: [ClimbController],
  providers: [ClimbService, TestAccountService],
})
export class ClimbModule {}
