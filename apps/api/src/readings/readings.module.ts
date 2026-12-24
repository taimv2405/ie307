import { Module } from "@nestjs/common";
import { LookupController } from "./lookup/lookup.controller.js";
import { PhraseFinderService } from "./lookup/phrase-finder.service.js";
import { WordLookupService } from "./lookup/word-lookup.service.js";
import { ReadingsController } from "./readings.controller.js";
import { ReadingsService } from "./readings.service.js";

@Module({
  controllers: [ReadingsController, LookupController],
  providers: [ReadingsService, PhraseFinderService, WordLookupService],
})
export class ReadingsModule {}
