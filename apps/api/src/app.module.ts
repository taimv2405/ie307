import { Module } from "@nestjs/common";
import { AiModule } from "@nestjs/ai";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { hours, minutes, ThrottlerModule } from "@nestjs/throttler";
import { AccountModule } from "./account/account.module.js";
import { ClimbModule } from "./climb/climb.module.js";
import { createAiOptions } from "./config/ai.config.js";
import { DatabaseModule } from "./database/database.module.js";
import { DictionaryModule } from "./dictionary/dictionary.module.js";
import { ExamModule } from "./exam/exam.module.js";
import { FeedbackModule } from "./feedback/feedback.module.js";
import { GamesModule } from "./games/games.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { NotificationsModule } from "./notifications/notifications.module.js";
import { ReadingsModule } from "./readings/readings.module.js";
import { ShadowingModule } from "./shadowing/shadowing.module.js";
import { SocialModule } from "./social/social.module.js";
import { SpeakingModule } from "./speaking/speaking.module.js";
import { TodayModule } from "./today/today.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AiModule.forRootAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: createAiOptions,
    }),
    // One learner must not use up the free AI requests of everyone else.
    ThrottlerModule.forRoot([
      { name: "burst", ttl: minutes(1), limit: 5 },
      { name: "daily", ttl: hours(24), limit: 30 },
    ]),
    DatabaseModule,
    HealthModule,
    AuthModule,
    AccountModule,
    ClimbModule,
    DictionaryModule,
    ExamModule,
    FeedbackModule,
    GamesModule,
    NotificationsModule,
    ReadingsModule,
    ShadowingModule,
    SocialModule,
    SpeakingModule,
    TodayModule,
  ],
})
export class AppModule {}
