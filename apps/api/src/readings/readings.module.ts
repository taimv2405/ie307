import { Module } from "@nestjs/common";
import { PhraseFinderService } from "./lookup/phrase-finder.service.js";
import { ReadingsController } from "./readings.controller.js";
import { ReadingsService } from "./readings.service.js";

@Module({
  controllers: [ReadingsController],
  providers: [ReadingsService, PhraseFinderService],
})
export class ReadingsModule {}
