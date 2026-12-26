import type {
  LearningLanguage,
  TodayAction,
  TodayState,
} from "@ie307/contracts";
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
const COFFEE = ["ja:coffee:店内で", "ja:coffee:持ち帰り"];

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
    language = "ja",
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
  it("fills every Japanese pack", async () => {
    const phrases = activityPhrasesSchema.parse(
      await service.getPhrases(userId, "ja"),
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
      id: "ja:coffee:gone",
      language: "ja",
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

    const phrases = await service.getPhrases(userId, "ja");
    expect(phrases.find(({ id }) => id === COFFEE[0])?.meaning).toBe(
      "dùng tại quán",
    );
    expect(phrases.some(({ id }) => id === "ja:coffee:gone")).toBe(false);
  });
});

describe("plans", () => {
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

  it("ignores unknown phrases and those of another activity", async () => {
    const state = await sync([
      {
        type: "addPlan",
        date: TODAY,
        activityId: "coffee",
        phraseIds: ["ja:coffee:nope", "en:coffee:to go", "ja:gym:筋トレ"],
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
      status: "known",
      stage: 4,
      dueOn: "2027-01-06",
      learnedOn: "2026-12-20",
    });
    expect(state.streak).toEqual({ days: 2, lastDate: TODAY });
  });

  it("counts only the first review of a card on a day", async () => {
    const state = await sync([
      addCoffee(),
      review(TODAY, "forgot"),
      review(TODAY, "good"),
    ]);
    expect(state.cards.at(-1)?.dueOn).toBe("2026-12-24");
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

describe("words", () => {
  const [id] = COFFEE;
  const remove: TodayAction = { type: "unsaveWord", phraseId: id };
  const relearn: TodayAction = { type: "relearn", phraseId: id, date: TODAY };
  const findCard = ({ cards }: TodayState) =>
    cards.find(({ phraseId }) => phraseId === id);

  it("leave the book for good, and the streak keeps their reviews", async () => {
    const state = await sync([addCoffee(), review(TODAY), remove]);
    expect(state.cards.map(({ phraseId }) => phraseId)).toEqual([COFFEE[1]]);
    expect(state.streak).toEqual({ days: 1, lastDate: TODAY });

    const later = await sync([review("2026-12-24"), relearn]);
    expect(findCard(later)).toBeUndefined();
    expect(later.streak.lastDate).toBe(TODAY);
  });

  it("start over when they come back, and can be reviewed the same day", async () => {
    await sync([addCoffee(), review("2026-12-22"), review(TODAY), remove]);
    const again = [addCoffee("2026-12-24"), review(TODAY, "hard")];
    for (const actions of [again, again]) {
      expect(findCard(await sync(actions))).toMatchObject({
        stage: 1,
        dueOn: "2026-12-24",
      });
    }
  });

  it("can be marked as known and learned again", async () => {
    const known = await sync([
      addCoffee(),
      { type: "markKnown", phraseId: id, date: TODAY },
    ]);
    expect(findCard(known)).toMatchObject({
      status: "known",
      dueOn: "2027-02-21",
      learnedOn: null,
    });
    expect(findCard(await sync([relearn]))).toMatchObject({
      status: "new",
      stage: 0,
      dueOn: TODAY,
    });
  });

  it("belong to one learner", async () => {
    await sync([addCoffee()]);
    await sync([remove, relearn], { as: await addUser() });
    expect(findCard(await sync([]))).toBeDefined();
  });
});

it("keeps accounts apart", async () => {
  await sync([addCoffee(), review(TODAY)]);
  const other = await addUser();
  expect((await sync([], { as: other })).cards).toEqual([]);
  expect((await sync([], { as: other })).streak.days).toBe(0);
});
