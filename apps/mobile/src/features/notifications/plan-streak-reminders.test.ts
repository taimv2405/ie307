import {
  type ChatRoomSummary,
  type ChatStreak,
  NO_STREAK,
} from "@ie307/contracts";

import { planStreakReminders } from "./plan-streak-reminders";

function chat(
  id: string,
  streak: Partial<ChatStreak>,
  status: ChatRoomSummary["status"] = "active",
) {
  return {
    id,
    status,
    streak: { ...NO_STREAK, ...streak },
  } as ChatRoomSummary;
}

const YESTERDAY = "2026-12-26";
const TODAY = "2026-12-27";
/** 3 PM in Vietnam. */
const AFTERNOON = new Date("2026-12-27T08:00:00Z");

function plan(rooms: ChatRoomSummary[], now = AFTERNOON) {
  return planStreakReminders(rooms, now).map(({ at, rooms: waiting }) => [
    at.toISOString(),
    waiting.map(({ id }) => id),
  ]);
}

it("reminds at 8 PM of streaks the learner has not written for", () => {
  expect(
    plan([
      chat("nobody wrote", { days: 3, lastDay: YESTERDAY }),
      chat("partner wrote", {
        days: 2,
        lastDay: YESTERDAY,
        partnerDay: TODAY,
      }),
      chat("I wrote", { days: 5, lastDay: YESTERDAY, myDay: TODAY }),
      chat("over", { days: 9, lastDay: "2026-12-20" }),
      chat("ended", { days: 4, lastDay: YESTERDAY }, "closed"),
      chat("none", {}),
    ]),
  ).toEqual([["2026-12-27T13:00:00.000Z", ["nobody wrote", "partner wrote"]]]);
});

it("reminds tomorrow of what is done today", () => {
  const done = chat("done", {
    days: 1,
    lastDay: TODAY,
    myDay: TODAY,
    partnerDay: TODAY,
  });
  expect(plan([done])).toEqual([["2026-12-28T13:00:00.000Z", ["done"]]]);
});

it("does not remind tonight after 8 PM", () => {
  const waiting = chat("waiting", { days: 3, lastDay: YESTERDAY });
  expect(plan([waiting], new Date("2026-12-27T13:30:00Z"))).toEqual([]);
});
