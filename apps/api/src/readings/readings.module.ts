import { Module } from "@nestjs/common";
import { DictionaryModule } from "../dictionary/dictionary.module.js";
import { LookupController } from "./lookup/lookup.controller.js";
import { MeaningFinderService } from "./lookup/meaning-finder.service.js";
import { WordLookupService } from "./lookup/word-lookup.service.js";
import { ReadingsController } from "./readings.controller.js";
import { ReadingsService } from "./readings.service.js";

@Module({
  imports: [DictionaryModule],
  controllers: [ReadingsController, LookupController],
  providers: [ReadingsService, MeaningFinderService, WordLookupService],
})
export class ReadingsModule {}
