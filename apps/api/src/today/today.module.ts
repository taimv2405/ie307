import { Module } from "@nestjs/common";
import { CustomActivityService } from "./custom-activity.service.js";
import { TodayController } from "./today.controller.js";
import { TodayService } from "./today.service.js";
import { ActivityWriterService } from "./writer/activity-writer.service.js";

@Module({
  controllers: [TodayController],
  providers: [TodayService, CustomActivityService, ActivityWriterService],
})
export class TodayModule {}
