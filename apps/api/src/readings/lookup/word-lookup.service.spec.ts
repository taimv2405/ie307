import {
  activityPhrasesSchema,
  type DictionaryWord,
  readTextResponseSchema,
  sentenceWordsResponseSchema,
  type TodayAction,
  wordLookupSchema,
} from "@ie307/contracts";
import { AiModule } from "@nestjs/ai";
import { FakeModel } from "@nestjs/ai/testing";
import { BadRequestException, NotFoundException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { getDrizzleToken } from "@nestjs/drizzle";
import { Test } from "@nestjs/testing";
import { ThrottlerModule } from "@nestjs/throttler";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDrizzleConfig } from "../../config/database.config.js";
import type { Database } from "../../db/relations.js";
import { readings, sentences, users } from "../../db/schema.js";
import { DictionaryService } from "../../dictionary/dictionary.service.js";
import { WordIndexFile } from "../../dictionary/word-index.js";
import { TodayService } from "../../today/today.service.js";
import { MeaningFinderService } from "./meaning-finder.service.js";
import { WordLookupService } from "./word-lookup.service.js";

const TITLE = "地震のとき";
const TEXT = "地震のときにどう行動すれば良いか考えます。";
const ACT = TEXT.indexOf("行動");
const ANSWER = {
  entry: 0,
  meaning: "hành động, ứng xử",
  translation: "Tôi nghĩ xem nên hành động thế nào khi có động đất.",
};
const ENGLISH_ANSWER = {
  entry: 0,
  meaning: "to act",
  translation: "I think about how to act during an earthquake.",
};
const TODAY = "2026-12-23";
const IN_VIETNAMESE = { start: ACT, meaningIn: "vi" } as const;
const IN_ENGLISH = { start: ACT, meaningIn: "en" } as const;

let db: Database;
let today: TodayService;
const wordIndex = new WordIndexFile();

async function addUser(email: string) {
  const [user] = await db
    .insert(users)
    .values({ email, name: "Learner" })
    .returning({ id: users.id });
  return user.id;
}

async function addSentence(userId: number) {
  const [reading] = await db
    .insert(readings)
    .values({ userId, title: TITLE })
    .returning({ id: readings.id });
  const [sentence] = await db
    .insert(sentences)
    .values({ readingId: reading.id, sortOrder: 0, text: TEXT })
    .returning({ id: sentences.id });
  return sentence.id;
}

async function createService(object: object = ANSWER) {
  const model = new FakeModel([{ object }]);
  const module = await Test.createTestingModule({
    imports: [
      AiModule.forRoot({ models: { lookup: model, lookupBackup: model } }),
      ThrottlerModule.forRoot(),
    ],
    providers: [
      WordLookupService,
      MeaningFinderService,
      DictionaryService,
      { provide: WordIndexFile, useValue: wordIndex },
      { provide: getDrizzleToken(), useValue: db },
    ],
  }).compile();
  module.useLogger(false);
  return { service: module.get(WordLookupService), model };
}

async function getWord(
  service: WordLookupService,
  userId: number,
  sentenceId: number,
): Promise<DictionaryWord> {
  const { tokens } = await service.getWords(userId, sentenceId);
  const word = tokens.find(({ start }) => start === ACT)?.words[0];
  if (!word) throw new Error("行動 was not found");
  return word;
}

beforeAll(async () => {
  const config = {
    getOrThrow: () => "pglite://memory",
  } as unknown as ConfigService;
  const options = await createDrizzleConfig(config);
  if (!("db" in options)) throw new Error("Expected an embedded database");
  db = options.db as unknown as Database;
  today = new TodayService(db);
  await today.onModuleInit();
}, 60_000);

describe("looking up a word", () => {
  it("splits a Japanese sentence into its words", async () => {
    const learner = await addUser("splitter@example.com");
    const { service } = await createService();
    const { tokens } = readTextResponseSchema.parse(
      await service.getWords(learner, await addSentence(learner)),
    );
    const surfaces = tokens.map(({ pieces }) =>
      pieces.map(({ text }) => text).join(""),
    );
    expect(surfaces).toEqual(expect.arrayContaining(["地震", "どう", "行動"]));
    expect(surfaces.join("")).toBe(TEXT);
  });

  it("splits many sentences at once, but only the learner's own", async () => {
    const learner = await addUser("many@example.com");
    const other = await addUser("other-many@example.com");
    const { service } = await createService();
    const own = [await addSentence(learner), await addSentence(learner)];

    const { sentences: found } = sentenceWordsResponseSchema.parse(
      await service.getWordsOfMany(learner, [...own, await addSentence(other)]),
    );
    expect(found.map(({ id }) => id).toSorted((a, b) => a - b)).toEqual(own);
    expect(found[0].tokens).toEqual(
      (await service.getWords(learner, found[0].id)).tokens,
    );
  });

  it("asks the model once for a word", async () => {
    const learner = await addUser("learner@example.com");
    const sentenceId = await addSentence(learner);
    const { service, model } = await createService();
    const word = await getWord(service, learner, sentenceId);

    const first = await service.lookUp(learner, sentenceId, IN_VIETNAMESE);
    const second = await service.lookUp(learner, sentenceId, IN_VIETNAMESE);

    expect(word).toMatchObject({ headword: "行動", reading: "こうどう" });
    expect(wordLookupSchema.parse(first)).toEqual({
      phraseId: word.phraseId,
      meaning: ANSWER.meaning,
      translation: ANSWER.translation,
    });
    expect(second).toEqual(first);
    expect(model.calls).toHaveLength(1);
  });

  it("keeps an answer for each language", async () => {
    const learner = await addUser("bilingual@example.com");
    const sentenceId = await addSentence(learner);
    const { service: vietnamese } = await createService();
    const { service: english, model } = await createService(ENGLISH_ANSWER);

    await vietnamese.lookUp(learner, sentenceId, IN_VIETNAMESE);
    const found = await english.lookUp(learner, sentenceId, IN_ENGLISH);
    const again = await english.lookUp(learner, sentenceId, IN_VIETNAMESE);

    expect(found.translation).toBe(ENGLISH_ANSWER.translation);
    expect(again.translation).toBe(ANSWER.translation);
    expect(model.calls).toHaveLength(1);
  });

  it("only works for the words of the learner's own readings", async () => {
    const learner = await addUser("owner@example.com");
    const stranger = await addUser("stranger@example.com");
    const sentenceId = await addSentence(learner);
    const { service, model } = await createService();

    await expect(service.getWords(stranger, sentenceId)).rejects.toThrow(
      NotFoundException,
    );
    await expect(
      service.lookUp(stranger, sentenceId, IN_VIETNAMESE),
    ).rejects.toThrow(NotFoundException);
    for (const start of [ACT + 1, TEXT.length - 1, TEXT.length]) {
      await expect(
        service.lookUp(learner, sentenceId, { start, meaningIn: "vi" }),
      ).rejects.toThrow(BadRequestException);
    }
    expect(model.calls).toHaveLength(0);
  });
});

describe("saving a word", () => {
  let learner: number;
  let sentenceId: number;
  let service: WordLookupService;
  let word: DictionaryWord;
  let userCount = 0;

  const add = (meaningIn: "vi" | "en" = "vi", userId = learner) =>
    service.addPhrase(userId, sentenceId, {
      start: ACT,
      phraseId: word.phraseId,
      meaningIn,
    });

  function sync(actions: TodayAction[], userId = learner) {
    return today.sync(userId, { language: "ja", actions });
  }

  async function getSaved(userId = learner) {
    const phrases = await today.getPhrases(userId, "ja");
    return activityPhrasesSchema.parse(
      phrases.filter(({ id }) => id === word.phraseId),
    );
  }

  beforeEach(async () => {
    userCount += 1;
    learner = await addUser(`saver${userCount}@example.com`);
    sentenceId = await addSentence(learner);
    ({ service } = await createService());
    word = await getWord(service, learner, sentenceId);
  });

  it("makes a Japanese card with the meaning in the sentence", async () => {
    await service.lookUp(learner, sentenceId, IN_VIETNAMESE);
    const phrase = await add();

    expect(phrase).toMatchObject({
      id: word.phraseId,
      activityId: null,
      readingTitle: TITLE,
      isFromChat: false,
      text: "行動",
      pronunciation: "こうどう",
      meaning: ANSWER.meaning,
      example: {
        text: TEXT,
        translation: ANSWER.translation,
        spans: [{ start: ACT, end: ACT + 2 }],
      },
    });
    const { cards } = await sync([
      { type: "saveWord", phraseId: phrase.id, date: TODAY },
      {
        type: "review",
        phraseId: phrase.id,
        rating: "good",
        date: TODAY,
      },
    ]);
    expect(cards).toMatchObject([{ phraseId: phrase.id, status: "learning" }]);
  });

  it("falls back on the dictionary without an answer of the model", async () => {
    expect(await add()).toMatchObject({
      meaning: word.vietnamese,
      example: { translation: null },
    });
  });

  it("does not give a word the meaning of another one", async () => {
    ({ service } = await createService({ ...ANSWER, entry: null }));
    await service.lookUp(learner, sentenceId, IN_VIETNAMESE);
    expect(await add()).toMatchObject({
      meaning: word.vietnamese,
      example: { translation: ANSWER.translation },
    });
  });

  it("keeps the meaning in English for who uses the app in English", async () => {
    await service.lookUp(learner, sentenceId, IN_VIETNAMESE);
    expect(await add("en")).toMatchObject({
      meaning: word.english[0],
      example: { translation: null },
    });
  });

  it("keeps the card when the reading is deleted", async () => {
    await add();
    await sync([{ type: "saveWord", phraseId: word.phraseId, date: TODAY }]);
    await db.delete(readings).where(eq(readings.userId, learner));
    expect((await sync([])).cards).toHaveLength(1);
    expect(await getSaved()).toHaveLength(1);
  });

  it("stays with the learner who saved it", async () => {
    const stranger = await addUser(`other${userCount}@example.com`);
    await expect(add("vi", stranger)).rejects.toThrow(NotFoundException);
    await add();
    const save: TodayAction = {
      type: "saveWord",
      phraseId: word.phraseId,
      date: TODAY,
    };
    expect((await sync([save], stranger)).cards).toEqual([]);
    expect(await getSaved(stranger)).toEqual([]);
  });
});
