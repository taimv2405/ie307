import { Module } from "@nestjs/common";
import { OpenPronounceProvider } from "./openpronounce.provider.js";
import { SpeakingController } from "./speaking.controller.js";
import { SpeakingAttemptService } from "./speaking-attempt.service.js";
import { SpeakingService } from "./speaking.service.js";

import { SpeakingCatalogController } from "./speaking-catalog.controller.js";
import { SpeakingCatalogService } from "./speaking-catalog.service.js";

@Module({
  controllers: [SpeakingController, SpeakingCatalogController],
  providers: [
    SpeakingService,
    OpenPronounceProvider,
    SpeakingCatalogService,
    SpeakingAttemptService,
  ],
})
export class SpeakingModule {}
