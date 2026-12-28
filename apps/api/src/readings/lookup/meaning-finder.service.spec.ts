import type { DictionaryWord } from "@ie307/contracts";
import { AiModule } from "@nestjs/ai";
import { FakeModel } from "@nestjs/ai/testing";
import { Test } from "@nestjs/testing";
import { expect, it } from "vitest";
import { MeaningFinderService } from "./meaning-finder.service.js";

const ACT = {
  entry: 0,
  meaning: "hành động",
  translation: "Nên hành động thế nào?",
};

it("asks the next model when the first answer is not usable", async () => {
  const lookup = new FakeModel([{ object: { ...ACT, meaning: "行動" } }]);
  const lookupBackup = new FakeModel([{ object: ACT }]);
  const module = await Test.createTestingModule({
    imports: [
      AiModule.forRoot({
        models: { lookup, lookupBackup },
        defaults: { retry: false },
      }),
    ],
    providers: [MeaningFinderService],
  }).compile();
  module.useLogger(false);

  const word = {
    phraseId: "word-act",
    headword: "行動",
    reading: "こうどう",
    english: ["action"],
  } as DictionaryWord;
  const found = await module
    .get(MeaningFinderService)
    .find("どう行動すれば良いか", { start: 2, end: 4 }, [word], "vi");
  expect(found).toEqual({
    phraseId: "word-act",
    meaning: ACT.meaning,
    translation: ACT.translation,
  });
});
