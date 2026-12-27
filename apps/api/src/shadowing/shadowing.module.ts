import { Module } from "@nestjs/common";
import { AzureSpeechClient } from "./azure-speech.client.js";
import { ShadowingController } from "./shadowing.controller.js";
import { ShadowingService } from "./shadowing.service.js";

@Module({
  controllers: [ShadowingController],
  providers: [ShadowingService, AzureSpeechClient],
})
export class ShadowingModule {}
