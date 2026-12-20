import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { DrizzleModule } from "@nestjs/drizzle";
import { drizzle } from "drizzle-orm/node-postgres";
import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";
import { relations } from "./db/relations.js";
import { ReadingsModule } from "./readings/readings.module.js";
import { SpeakingModule } from "./speaking/speaking.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        drizzle,
        connection: config.getOrThrow<string>("DATABASE_URL"),
        relations,
      }),
    }),
    ReadingsModule,
    SpeakingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
