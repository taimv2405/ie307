import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { DatabaseModule } from "./database/database.module.js";
import { ExamModule } from "./exam/exam.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { ReadingsModule } from "./readings/readings.module.js";
import { SocialModule } from "./social/social.module.js";
import { SpeakingModule } from "./speaking/speaking.module.js";
import { TodayModule } from "./today/today.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    HealthModule,
    AuthModule,
    ExamModule,
    ReadingsModule,
    SocialModule,
    SpeakingModule,
    TodayModule,
  ],
})
export class AppModule {}
