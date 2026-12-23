import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AiModule } from "@nestjs/ai";
import { hours, minutes, ThrottlerModule } from "@nestjs/throttler";
import { CustomActivityService } from "./custom-activity.service.js";
import { TodayController } from "./today.controller.js";
import { TodayService } from "./today.service.js";
import { ActivityWriterService } from "./writer/activity-writer.service.js";
import { createAiOptions } from "./writer/models.js";

@Module({
  imports: [
    AiModule.forRootAsync({
      inject: [ConfigService],
      useFactory: createAiOptions,
    }),
    // One learner must not use up the free AI requests of everyone else.
    ThrottlerModule.forRoot([
      { name: "burst", ttl: minutes(1), limit: 5 },
      { name: "daily", ttl: hours(24), limit: 30 },
    ]),
  ],
  controllers: [TodayController],
  providers: [TodayService, CustomActivityService, ActivityWriterService],
})
export class TodayModule {}
