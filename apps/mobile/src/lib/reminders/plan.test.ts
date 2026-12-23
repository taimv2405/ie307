import i18n from "@/lib/i18n";

import {
  describeReminder,
  isReminderUrl,
  minutesUntilReminder,
  planReminders,
  REMINDER_DAYS,
} from "./plan";

const EVENING = 20 * 60;

describe("planReminders", () => {
  it("starts today when the time is still ahead", () => {
    const plan = planReminders({
      now: new Date(2026, 11, 23, 9, 0),
      minutes: EVENING,
      cards: [],
    });

    expect(plan).toHaveLength(REMINDER_DAYS);
    expect(plan[0]?.at).toEqual(new Date(2026, 11, 23, 20, 0));
    expect(plan[0]?.id).toBe("study-reminder:2026-12-23");
    expect(plan.at(-1)?.id).toBe("study-reminder:2026-12-29");
  });

  it("starts tomorrow once the time has passed, across the year", () => {
    const plan = planReminders({
      now: new Date(2026, 11, 31, 20, 0),
      minutes: EVENING,
      cards: [],
    });

    expect(plan[0]?.at).toEqual(new Date(2027, 0, 1, 20, 0));
    expect(plan).toHaveLength(REMINDER_DAYS);
  });

  it("keeps the minutes of the chosen time", () => {
    const [first] = planReminders({
      now: new Date(2026, 11, 23, 9, 0),
      minutes: 21 * 60 + 30,
      cards: [],
      days: 1,
    });

    expect(first?.at).toEqual(new Date(2026, 11, 23, 21, 30));
  });

  it("counts the cards due by each day, longest waiting named first", () => {
    const plan = planReminders({
      now: new Date(2026, 11, 23, 9, 0),
      minutes: EVENING,
      cards: [
        { headword: "latte", dueOn: "2026-12-24" },
        { headword: "refill", dueOn: "2026-12-20" },
        { headword: "to go", dueOn: "2026-12-23" },
        { headword: "decaf", dueOn: "2026-12-22" },
      ],
      days: 3,
    });

    expect(plan.map(({ dueCount }) => dueCount)).toEqual([3, 4, 4]);
    expect(plan[0]?.words).toEqual(["refill", "decaf", "to go"]);
    expect(plan[0]?.url).toBe("/review");
  });

  it("opens the plan for today on a day with nothing due", () => {
    const [first] = planReminders({
      now: new Date(2026, 11, 23, 9, 0),
      minutes: EVENING,
      cards: [{ headword: "latte", dueOn: "2026-12-30" }],
      days: 1,
    });

    expect(first).toMatchObject({ dueCount: 0, words: [], url: "/" });
  });
});

describe("describeReminder", () => {
  const [due] = planReminders({
    now: new Date(2026, 11, 23, 9, 0),
    minutes: EVENING,
    cards: [
      { headword: "refill", dueOn: "2026-12-20" },
      { headword: "to go", dueOn: "2026-12-23" },
    ],
    days: 1,
  });

  it("names the due cards in the app language", () => {
    expect(describeReminder(due!, i18n.getFixedT("vi"))).toMatchObject({
      title: "2 thẻ đang chờ ôn",
      body: "Ôn lại: refill, to go",
      url: "/review",
    });
    expect(describeReminder(due!, i18n.getFixedT("en")).title).toBe(
      "2 cards are waiting for review",
    );
  });

  it("asks about today when nothing is due", () => {
    const idle = { ...due!, dueCount: 0, words: [], url: "/" as const };

    expect(describeReminder(idle, i18n.getFixedT("vi")).title).toBe(
      "Đến giờ học rồi",
    );
  });
});

describe("isReminderUrl", () => {
  it("lets only the review and today screens through", () => {
    expect(isReminderUrl("/review")).toBe(true);
    expect(isReminderUrl("/")).toBe(true);
    expect(isReminderUrl("/settings")).toBe(false);
    expect(isReminderUrl(undefined)).toBe(false);
  });
});

describe("minutesUntilReminder", () => {
  it("counts to a time later today", () => {
    expect(minutesUntilReminder(new Date(2026, 11, 23, 18, 30), EVENING)).toBe(
      90,
    );
  });

  it("rounds a part minute up", () => {
    expect(
      minutesUntilReminder(new Date(2026, 11, 23, 19, 52, 30), EVENING),
    ).toBe(8);
  });

  it("counts to tomorrow once the time has passed", () => {
    expect(
      minutesUntilReminder(new Date(2026, 11, 23, 20, 0, 1), EVENING),
    ).toBe(24 * 60);
  });
});
