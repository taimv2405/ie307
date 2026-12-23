import { Global, Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { DrizzleModule } from "@nestjs/drizzle";
import { createDrizzleConfig } from "../config/database.config.js";

@Global()
@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: createDrizzleConfig,
    }),
  ],
  exports: [DrizzleModule],
})
export class DatabaseModule {}
