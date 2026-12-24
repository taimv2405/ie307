import { AiModule } from "@nestjs/ai";
import { FakeModel } from "@nestjs/ai/testing";
import { Test } from "@nestjs/testing";
import { expect, it } from "vitest";
import { PhraseFinderService } from "./phrase-finder.service.js";

const PICK_UP = {
  headword: "pick up",
  wordNumbers: [1, 3],
  isName: false,
  pronunciation: "/pɪk ʌp/",
  meaning: "nhặt lên",
  translation: "Linh cầm đại một cuốn lên.",
};

it("asks the next model when the first answer is not usable", async () => {
  const lookup = new FakeModel([{ object: { ...PICK_UP, wordNumbers: [3] } }]);
  const lookupBackup = new FakeModel([{ object: PICK_UP }]);
  const module = await Test.createTestingModule({
    imports: [
      AiModule.forRoot({
        models: { lookup, lookupBackup },
        defaults: { retry: false },
      }),
    ],
    providers: [PhraseFinderService],
  }).compile();
  module.useLogger(false);

  const phrase = await module
    .get(PhraseFinderService)
    .find("Linh picked one up at random.", 1);
  expect(phrase).toMatchObject({ headword: "pick up", wordIndexes: [1, 3] });
});
