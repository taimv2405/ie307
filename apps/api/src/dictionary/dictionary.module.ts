import { Module } from "@nestjs/common";
import { DictionaryController } from "./dictionary.controller.js";
import { DictionaryService } from "./dictionary.service.js";
import { WordIndexFile } from "./word-index.js";

@Module({
  controllers: [DictionaryController],
  providers: [DictionaryService, WordIndexFile],
  exports: [DictionaryService],
})
export class DictionaryModule {}
