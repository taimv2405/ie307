import {
  CLIMB_FLOORS,
  CLIMB_ROUTES,
  CLIMB_RULES,
  type ClimbFloor,
  type ClimbReward,
} from "@ie307/contracts";

import { FRAMES } from "@/components/look/frames";
import en from "@/lib/i18n/locales/en/translation.json";
import vi from "@/lib/i18n/locales/vi/translation.json";

const REWARDS = CLIMB_FLOORS.flatMap((floor) =>
  CLIMB_RULES[floor].rewards.map((reward) => ({ floor, ...reward })),
);

function getNames({ nameCard, look, season }: typeof en | typeof vi) {
  return {
    paper: nameCard.papers,
    pattern: nameCard.patterns,
    frame: look.frames,
    season: season.names,
  } satisfies Record<ClimbReward["kind"], Record<string, string>>;
}

it("gives nothing twice", () => {
  const ids = REWARDS.map(({ kind, id }) => `${kind} ${id}`);
  expect(new Set(ids).size).toBe(ids.length);
});

it.each([
  ["en", getNames(en)],
  ["vi", getNames(vi)],
])("has a name for every reward in %s", (_, names) => {
  for (const { kind, id } of REWARDS) {
    expect((names[kind] as Record<string, string>)[id]).toBeTruthy();
  }
});

it("asks for more on the way down, and gives no less for it", () => {
  const down: ClimbFloor[] = CLIMB_ROUTES.sea.slice(1);
  for (const [index, floor] of down.entries()) {
    if (index === 0) continue;
    const { points, lanterns, rewards } = CLIMB_RULES[floor];
    const above = CLIMB_RULES[down[index - 1]];
    expect(points).toBeGreaterThan(above.points);
    expect(lanterns.duel).toBeGreaterThanOrEqual(above.lanterns.duel);
    expect(lanterns.study).toBeGreaterThanOrEqual(above.lanterns.study);
    expect(rewards.length).toBeGreaterThanOrEqual(above.rewards.length);
  }
});

it("has frames that move for floors that take six weeks or more", () => {
  for (const reward of REWARDS) {
    if (reward.kind !== "frame") continue;
    const { motion, mover } = FRAMES[reward.id];
    const isMoving = motion !== undefined || mover !== undefined;
    expect([reward.id, isMoving]).toEqual([
      reward.id,
      CLIMB_RULES[reward.floor].points >= 600,
    ]);
  }
});
