import type { LearningLanguage, TodayAction } from "@ie307/contracts";
import {
  ACTIVITY_IDS,
  activityPhrasesSchema,
  todayStateSchema,
} from "@ie307/contracts";
import type { ConfigService } from "@nestjs/config";
import { eq } from "drizzle-orm";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDrizzleConfig } from "../config/database.config.js";
import type { Database } from "../db/relations.js";
import { activityPhrases, phraseCards, users } from "../db/schema.js";
import { TodayService } from "./today.service.js";

const TODAY = "2026-12-23";
const COFFEE = ["en:coffee:to go", "en:coffee:grab a coffee"];

let db: Database;
let service: TodayService;
let userId: number;
let userCount = 0;

async function addUser() {
  userCount += 1;
  const [user] = await db
    .insert(users)
    .values({ email: `learner${userCount}@example.com`, name: "Learner" })
    .returning({ id: users.id });
  return user.id;
}

function sync(
  actions: TodayAction[],
  {
    language = "en",
    as = userId,
  }: { language?: LearningLanguage; as?: number } = {},
) {
  return service.sync(as, { language, actions });
}

function addCoffee(date = TODAY): TodayAction {
  return { type: "addPlan", date, activityId: "coffee", phraseIds: COFFEE };
}

function review(date: string, rating: "forgot" | "hard" | "good" = "good") {
  return { type: "review", phraseId: COFFEE[0], rating, date } as const;
}

beforeAll(async () => {
  const config = {
    getOrThrow: () => "pglite://memory",
  } as unknown as ConfigService;
  const options = await createDrizzleConfig(config);
  if (!("db" in options)) throw new Error("Expected an embedded database");
  db = options.db as unknown as Database;
  service = new TodayService(db);
  await service.onModuleInit();
}, 60_000);

beforeEach(async () => {
  userId = await addUser();
});

describe("phrases", () => {
  it.each(["en", "ja"] as const)("fills every %s pack", async (language) => {
    const phrases = activityPhrasesSchema.parse(
      await service.getPhrases(userId, language),
    );
    for (const activityId of ACTIVITY_IDS) {
      const items = phrases.filter(
        (phrase) => phrase.activityId === activityId,
      );
      expect(items.length).toBeGreaterThanOrEqual(4);
    }
    for (const { example } of phrases) {
      expect(example.spans.length).toBeGreaterThan(0);
      expect(example.text).not.toMatch(/[[\]]/);
    }
  });

  it("restores the texts and hides removed phrases on the next start", async () => {
    await db
      .update(activityPhrases)
      .set({ meaning: "outdated" })
      .where(eq(activityPhrases.id, COFFEE[0]));
    await db.insert(activityPhrases).values({
      id: "en:coffee:gone",
      language: "en",
      activityId: "coffee",
      text: "gone",
      meaning: "x",
      usage: "x",
      grammarPattern: "x",
      exampleText: "x",
      exampleTranslation: "x",
      exampleSpans: [],
      sortOrder: 99,
    });
    await service.onModuleInit();

    const phrases = await service.getPhrases(userId, "en");
    expect(phrases.find(({ id }) => id === COFFEE[0])?.meaning).toBe("mang đi");
    expect(phrases.some(({ id }) => id === "en:coffee:gone")).toBe(false);
  });
});

describe("plans", () => {
  it("lists the new cards in the order of the pack", async () => {
    const { cards } = await sync([addCoffee()]);
    expect(cards.map(({ phraseId }) => phraseId)).toEqual(COFFEE);
  });

  it("starts empty", async () => {
    expect(await sync([])).toEqual({
      activities: [],
      plans: [],
      usedPhraseIds: [],
      cards: [],
      streak: { days: 0, lastDate: null },
    });
  });

  it("saves the pack and makes its phrases due the same day", async () => {
    const state = todayStateSchema.parse(await sync([addCoffee()]));
    expect(state.plans).toEqual([
      { date: TODAY, activityId: "coffee", phraseIds: COFFEE },
    ]);
    expect(state.cards.map(({ status, dueOn }) => [status, dueOn])).toEqual([
      ["new", TODAY],
      ["new", TODAY],
    ]);
  });

  it("changes nothing when the same actions arrive twice", async () => {
    const actions: TodayAction[] = [
      addCoffee(),
      { type: "setUsed", phraseId: COFFEE[0], used: true, date: TODAY },
      review(TODAY),
    ];
    const once = await sync(actions);
    expect(await sync(actions)).toEqual(once);
  });

  it("ignores unknown phrases and those of another activity or language", async () => {
    const state = await sync([
      {
        type: "addPlan",
        date: TODAY,
        activityId: "coffee",
        phraseIds: ["en:coffee:nope", "ja:coffee:店内で", "en:gym:work out"],
      },
      { type: "setUsed", phraseId: "nope", used: true, date: TODAY },
      { type: "review", phraseId: "nope", rating: "good", date: TODAY },
    ]);
    expect(state.plans).toEqual([]);
    expect(state.cards).toEqual([]);
    expect(state.usedPhraseIds).toEqual([]);
  });

  it("takes back the new cards of a removed plan but keeps reviewed ones", async () => {
    const state = await sync([
      addCoffee(),
      review(TODAY),
      { type: "removePlan", date: TODAY, activityId: "coffee" },
    ]);
    expect(state.plans).toEqual([]);
    expect(state.cards.map(({ phraseId }) => phraseId)).toEqual([COFFEE[0]]);
  });

  it("keeps cards that another day still uses", async () => {
    const state = await sync([
      addCoffee("2026-12-20"),
      addCoffee(),
      { type: "removePlan", date: TODAY, activityId: "coffee" },
    ]);
    expect(state.cards).toHaveLength(2);
  });

  it("stops returning past plans once they are closed", async () => {
    const state = await sync([
      addCoffee("2026-12-22"),
      addCoffee(),
      { type: "closePlans", before: TODAY },
    ]);
    expect(state.plans.map(({ date }) => date)).toEqual([TODAY]);
  });
});

it("marks and unmarks a phrase as used", async () => {
  const mark = (used: boolean): TodayAction => ({
    type: "setUsed",
    phraseId: COFFEE[1],
    used,
    date: TODAY,
  });
  expect((await sync([mark(true)])).usedPhraseIds).toEqual([COFFEE[1]]);
  expect((await sync([mark(false)])).usedPhraseIds).toEqual([]);
});

describe("reviews", () => {
  it("moves the card on and counts the days in a row", async () => {
    const state = await sync([
      addCoffee("2026-12-20"),
      review("2026-12-20"),
      review("2026-12-22"),
      review(TODAY),
    ]);
    expect(state.cards.find((card) => card.phraseId === COFFEE[0])).toEqual({
      phraseId: COFFEE[0],
      status: "learning",
      dueOn: "2026-12-30",
    });
    expect(state.streak).toEqual({ days: 2, lastDate: TODAY });
  });

  it("counts only the first review of a card on a day", async () => {
    const state = await sync([
      addCoffee(),
      review(TODAY, "forgot"),
      review(TODAY, "good"),
    ]);
    expect(
      state.cards.find(({ phraseId }) => phraseId === COFFEE[0])?.dueOn,
    ).toBe("2026-12-24");
    const [card] = await db
      .select({ stage: phraseCards.stage })
      .from(phraseCards)
      .where(eq(phraseCards.dueOn, "2026-12-24"))
      .limit(1);
    expect(card.stage).toBe(1);
  });

  it("does not accept a day that has not started anywhere", async () => {
    const state = await sync([addCoffee(), review("2099-01-01")]);
    expect(state.streak.days).toBe(0);
  });
});

it("keeps accounts and languages apart", async () => {
  await sync([addCoffee(), review(TODAY)]);
  const other = await addUser();
  expect((await sync([], { as: other })).cards).toEqual([]);

  const japanese = await sync([], { language: "ja" });
  expect(japanese.cards).toEqual([]);
  expect(japanese.plans).toEqual([]);
  // The streak is about the habit, so it is shared.
  expect(japanese.streak.days).toBe(1);
});
