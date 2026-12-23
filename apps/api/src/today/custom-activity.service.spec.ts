import {
  type CreateActivityRequest,
  createdActivitySchema,
  todayStateSchema,
} from "@ie307/contracts";
import { AiModule, type AiModuleOptions } from "@nestjs/ai";
import { type FakeAnswer, FakeModel, providerError } from "@nestjs/ai/testing";
import {
  ServiceUnavailableException,
  UnprocessableEntityException,
} from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { getDrizzleToken } from "@nestjs/drizzle";
import { Test } from "@nestjs/testing";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { activityPhrases, customActivities, users } from "../db/schema.js";
import { CustomActivityService } from "./custom-activity.service.js";
import { TodayService } from "./today.service.js";
import { ActivityWriterService } from "./writer/activity-writer.service.js";

const TODAY = "2026-12-23";
const HAIRCUT: CreateActivityRequest = {
  language: "en",
  level: "B1",
  text: "chiều nay đi cắt tóc",
};
const DRAFT = {
  isActivity: true,
  title: "Cắt tóc",
  emoji: "💇",
  phrases: ["just a trim", "a bit shorter", "off the sides", "blow-dry"].map(
    (text) => ({
      text,
      pronunciation: "/x/",
      meaning: "nghĩa",
      usage: "Nói với thợ.",
      grammarPattern: "I'd like + danh từ",
      example: `I'd like [${text}].`,
      exampleTranslation: "Cho mình…",
    }),
  ),
};

let db: Database;
let today: TodayService;
let learner: number;
let stranger: number;
let userCount = 0;

async function addUser() {
  userCount += 1;
  const [user] = await db
    .insert(users)
    .values({ email: `writer${userCount}@example.com`, name: "Secret Name" })
    .returning({ id: users.id });
  return user.id;
}

/** Two models that both give this answer. */
function answering(answer: FakeAnswer) {
  return { default: new FakeModel([answer]), backup: new FakeModel([answer]) };
}

async function createService(models: AiModuleOptions["models"]) {
  const module = await Test.createTestingModule({
    imports: [AiModule.forRoot({ models, defaults: { retry: false } })],
    providers: [
      CustomActivityService,
      ActivityWriterService,
      { provide: getDrizzleToken(), useValue: db },
    ],
  }).compile();
  module.useLogger(false);
  return module.get(CustomActivityService);
}

async function createHaircut() {
  const service = await createService(answering({ object: DRAFT }));
  return service.create(learner, HAIRCUT);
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

beforeEach(async () => {
  learner = await addUser();
  stranger = await addUser();
});

describe("writing", () => {
  it("sends only the text, language and level to the model", async () => {
    const model = new FakeModel([{ object: DRAFT }]);
    const service = await createService({ default: model, backup: model });
    const created = createdActivitySchema.parse(
      await service.create(learner, HAIRCUT),
    );

    expect(created.activity).toMatchObject({ title: "Cắt tóc", emoji: "💇" });
    expect(created.phrases).toHaveLength(4);
    expect(model.lastCall?.lastUserMessage).toContain(HAIRCUT.text);
    expect(model.lastCall?.instructions).toContain("B1");
    const sent = JSON.stringify(model.lastCall?.options.prompt);
    expect(sent).not.toMatch(/Secret Name|example\.com/);
  });

  it("uses the next model when the first one is too busy", async () => {
    const service = await createService({
      default: {
        model: new FakeModel([providerError(503)]),
        fallback: "backup",
      },
      backup: new FakeModel([{ object: DRAFT }]),
    });
    const { phrases } = await service.create(learner, HAIRCUT);
    expect(phrases).toHaveLength(4);
  });

  it("asks the next model when the first answer is not usable", async () => {
    const service = await createService({
      default: new FakeModel(["not json"]),
      backup: new FakeModel([{ object: DRAFT }]),
    });
    const { phrases } = await service.create(learner, HAIRCUT);
    expect(phrases).toHaveLength(4);
  });

  it.each([
    [
      "refuses a text that is no activity",
      { object: { ...DRAFT, isActivity: false, phrases: [] } },
      UnprocessableEntityException,
    ],
    ["reports a busy model", providerError(503), ServiceUnavailableException],
    ["reports a broken answer", "not json", ServiceUnavailableException],
    [
      "reports a pack that is too small",
      { object: { ...DRAFT, phrases: DRAFT.phrases.slice(0, 2) } },
      ServiceUnavailableException,
    ],
  ])("%s and saves nothing", async (_, answer, error) => {
    const service = await createService(answering(answer));
    await expect(service.create(learner, HAIRCUT)).rejects.toThrow(error);
    expect(
      (await today.sync(learner, { language: "en", actions: [] })).activities,
    ).toEqual([]);
  });
});

describe("using", () => {
  it("works like a ready-made activity", async () => {
    const { activity, phrases } = await createHaircut();
    const phraseIds = phrases.map(({ id }) => id);
    const state = todayStateSchema.parse(
      await today.sync(learner, {
        language: "en",
        actions: [
          { type: "addPlan", date: TODAY, activityId: activity.id, phraseIds },
          { type: "setUsed", phraseId: phraseIds[0], used: true, date: TODAY },
          {
            type: "review",
            phraseId: phraseIds[1],
            rating: "good",
            date: TODAY,
          },
        ],
      }),
    );
    expect(state.activities).toEqual([activity]);
    expect(state.plans).toEqual([
      { date: TODAY, activityId: activity.id, phraseIds },
    ]);
    expect(state.usedPhraseIds).toEqual([phraseIds[0]]);
    expect(state.cards).toHaveLength(4);
    expect(state.streak.days).toBe(1);
  });

  it("stays with the learner who typed it, in that language", async () => {
    const { activity, phrases } = await createHaircut();
    const ids = phrases.map(({ id }) => id);
    async function getOwnIds(userId: number, language: "en" | "ja") {
      const visible = await today.getPhrases(userId, language);
      return visible.map(({ id }) => id).filter((id) => ids.includes(id));
    }
    expect(await getOwnIds(learner, "en")).toEqual(ids);
    expect(await getOwnIds(learner, "ja")).toEqual([]);
    expect(await getOwnIds(stranger, "en")).toEqual([]);

    const state = await today.sync(stranger, {
      language: "en",
      actions: [
        {
          type: "addPlan",
          date: TODAY,
          activityId: activity.id,
          phraseIds: ids,
        },
        { type: "setUsed", phraseId: ids[0], used: true, date: TODAY },
      ],
    });
    expect(state).toMatchObject({
      activities: [],
      plans: [],
      usedPhraseIds: [],
      cards: [],
    });
  });

  it("is still there after a restart", async () => {
    const { phrases } = await createHaircut();
    await today.onModuleInit();
    const visible = await today.getPhrases(learner, "en");
    expect(visible.map(({ id }) => id)).toContain(phrases[0].id);
  });

  it("goes away with the account", async () => {
    const { activity, phrases } = await createHaircut();
    await today.sync(learner, {
      language: "en",
      actions: [
        {
          type: "addPlan",
          date: TODAY,
          activityId: activity.id,
          phraseIds: phrases.map(({ id }) => id),
        },
        { type: "setUsed", phraseId: phrases[0].id, used: true, date: TODAY },
        {
          type: "review",
          phraseId: phrases[0].id,
          rating: "good",
          date: TODAY,
        },
      ],
    });
    await db.delete(users).where(eq(users.id, learner));

    const [activities, left] = await Promise.all([
      db
        .select()
        .from(customActivities)
        .where(eq(customActivities.userId, learner)),
      db
        .select()
        .from(activityPhrases)
        .where(eq(activityPhrases.activityId, activity.id)),
    ]);
    expect([activities, left]).toEqual([[], []]);
  });
});
