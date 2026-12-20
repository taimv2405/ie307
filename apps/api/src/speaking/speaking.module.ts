import { Module } from "@nestjs/common";
import { OpenPronounceProvider } from "./openpronounce.provider.js";
import { SpeakingController } from "./speaking.controller.js";
import { SpeakingService } from "./speaking.service.js";

@Module({
  controllers: [SpeakingController],
  providers: [SpeakingService, OpenPronounceProvider],
})
export class SpeakingModule {}
