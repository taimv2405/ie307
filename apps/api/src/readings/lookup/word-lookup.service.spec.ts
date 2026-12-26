import {
  activityPhrasesSchema,
  type TodayAction,
  wordLookupSchema,
} from "@ie307/contracts";
import { AiModule } from "@nestjs/ai";
import { FakeModel } from "@nestjs/ai/testing";
import { NotFoundException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { getDrizzleToken } from "@nestjs/drizzle";
import { Test } from "@nestjs/testing";
import { ThrottlerModule } from "@nestjs/throttler";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDrizzleConfig } from "../../config/database.config.js";
import type { Database } from "../../db/relations.js";
import { readings, sentences, users } from "../../db/schema.js";
import { TodayService } from "../../today/today.service.js";
import { PhraseFinderService } from "./phrase-finder.service.js";
import { WordLookupService } from "./word-lookup.service.js";

const PICKED = 1;
const UP = 3;
const PICK_UP = {
  headword: "pick up",
  wordNumbers: [PICKED, UP],
  isName: false,
  pronunciation: "/pɪk ʌp/",
  meaning: "nhặt lên",
  translation: "Linh cầm đại một cuốn lên.",
};

const TODAY = "2026-12-23";

let db: Database;
let today: TodayService;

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
    .values({ userId, title: "The Night Market" })
    .returning({ id: readings.id });
  const [sentence] = await db
    .insert(sentences)
    .values({
      readingId: reading.id,
      sortOrder: 0,
      text: "Linh picked one up at random.",
    })
    .returning({ id: sentences.id });
  return sentence.id;
}

async function createService() {
  const model = new FakeModel([{ object: PICK_UP }]);
  const module = await Test.createTestingModule({
    imports: [
      AiModule.forRoot({ models: { lookup: model, lookupBackup: model } }),
      ThrottlerModule.forRoot(),
    ],
    providers: [
      WordLookupService,
      PhraseFinderService,
      { provide: getDrizzleToken(), useValue: db },
    ],
  }).compile();
  module.useLogger(false);
  return { service: module.get(WordLookupService), model };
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
  it("asks the model once for all words of a phrase", async () => {
    const learner = await addUser("learner@example.com");
    const sentenceId = await addSentence(learner);
    const { service, model } = await createService();

    const picked = await service.lookUp(learner, sentenceId, PICKED);
    const up = await service.lookUp(learner, sentenceId, UP);

    expect(wordLookupSchema.parse(picked)).toMatchObject({
      headword: "pick up",
      translation: PICK_UP.translation,
      spans: [
        { start: 5, end: 11 },
        { start: 16, end: 18 },
      ],
    });
    expect(up).toEqual(picked);
    expect(model.calls).toHaveLength(1);
  });

  it("only works in the learner's own readings", async () => {
    const learner = await addUser("owner@example.com");
    const stranger = await addUser("stranger@example.com");
    const sentenceId = await addSentence(learner);
    const { service, model } = await createService();

    await service.lookUp(learner, sentenceId, PICKED);
    await expect(service.lookUp(stranger, sentenceId, PICKED)).rejects.toThrow(
      NotFoundException,
    );
    expect(model.calls).toHaveLength(1);
  });
});

describe("saving a word", () => {
  let learner: number;
  let sentenceId: number;
  let phraseId: string;
  let save: TodayAction;
  let review: TodayAction;
  let userCount = 0;

  function sync(actions: TodayAction[], userId = learner) {
    return today.sync(userId, { language: "ja", actions });
  }

  async function getSaved(userId = learner) {
    const phrases = await today.getPhrases(userId, "ja");
    return activityPhrasesSchema.parse(
      phrases.filter(({ id }) => id === phraseId),
    );
  }

  beforeEach(async () => {
    userCount += 1;
    learner = await addUser(`saver${userCount}@example.com`);
    sentenceId = await addSentence(learner);
    const { service } = await createService();
    ({ phraseId } = await service.lookUp(learner, sentenceId, PICKED));
    save = { type: "saveWord", phraseId, date: TODAY };
    review = { type: "review", phraseId, rating: "good", date: TODAY };
  });

  it("makes a card that is still there after a restart", async () => {
    await sync([save]);
    await today.onModuleInit();

    expect(await getSaved()).toMatchObject([
      {
        activityId: null,
        readingTitle: "The Night Market",
        text: "pick up",
        meaning: PICK_UP.meaning,
        example: {
          text: "Linh picked one up at random.",
          translation: PICK_UP.translation,
          spans: [
            { start: 5, end: 11 },
            { start: 16, end: 18 },
          ],
        },
      },
    ]);
    const { cards } = await sync([review]);
    expect(cards).toEqual([
      {
        phraseId,
        status: "learning",
        stage: 2,
        learnedOn: TODAY,
        dueOn: "2026-12-26",
      },
    ]);
  });

  it("counts a review sent together with the word, saved twice", async () => {
    const { cards } = await sync([save, save, review]);
    expect(cards).toMatchObject([{ phraseId, status: "learning" }]);
  });

  it("can be undone, also after a review", async () => {
    const unsave: TodayAction = { type: "unsaveWord", phraseId };
    expect((await sync([save, unsave])).cards).toEqual([]);
    expect((await sync([save, review, unsave])).cards).toEqual([]);
  });

  it("keeps the sentence when the reading is deleted", async () => {
    await sync([save]);
    await db.delete(readings).where(eq(readings.userId, learner));
    expect((await sync([])).cards).toHaveLength(1);
    expect(await getSaved()).toHaveLength(1);
  });

  it("stays with the learner who saved it", async () => {
    const stranger = await addUser(`other${userCount}@example.com`);
    expect((await sync([save], stranger)).cards).toEqual([]);
    await sync([save]);
    expect((await sync([save, review], stranger)).cards).toEqual([]);
    expect(await getSaved(stranger)).toEqual([]);
  });
});
