import { getTimeLeft } from "./get-time-left";
import { joinHeard } from "./join-heard";
import { isStale, putMary, useMaryGames } from "./mary-games";
import { isQuietHour, isSilenced, useMarySettings } from "./mary-settings";
import { getRinging, getStage } from "./mary-stage";
import { TEST_RECORD, toTestMary } from "./test-mary";

jest.mock("@/lib/auth", () => ({ useAuthUser: () => ({ id: "1" }) }));
jest.mock("./mary-api");

const NOBODY = new Set<string>();
const CALL = {
  candidateIds: ["airport", "station", "zoo"] as const,
  isRecording: false,
  listensLeft: 3,
};
const call = { ...CALL, candidateIds: [...CALL.candidateIds] };

describe("the stage", () => {
  it("follows a round of the game", () => {
    const hand = ["airport" as const];
    expect(
      getStage(toTestMary({ status: "invited", phase: null }), NOBODY),
    ).toBe("invited");
    expect(getStage(toTestMary({ me: { hand } }), NOBODY)).toBe("placing");
    expect(getStage(toTestMary(), NOBODY)).toBe("waiting");

    const ringing = toTestMary({ phase: "answering", me: { call } });
    expect(getStage(ringing, NOBODY)).toBe("ringing");
    const { key } = getRinging(ringing)!;
    expect(getStage(ringing, new Set([key]))).toBe("listening");

    const answered = { calls: [TEST_RECORD] };
    expect(
      getStage(toTestMary({ phase: "answering", me: answered }), NOBODY),
    ).toBe("reveal");
    expect(
      getStage(
        toTestMary({ phase: "result", me: { ...answered, seenRound: 1 } }),
        NOBODY,
      ),
    ).toBe("waiting");
  });

  it("shows the last result before the next turn in the slow pace", () => {
    const me = { calls: [TEST_RECORD], hand: ["zoo" as const] };
    const game = toTestMary({ pace: "slow", round: 2, me });
    expect(getStage(game, NOBODY)).toBe("reveal");
    expect(
      getStage({ ...game, me: { ...game.me, seenRound: 1 } }, NOBODY),
    ).toBe("placing");
  });

  it("does not hold up the next round of a live game", () => {
    const me = { calls: [TEST_RECORD], hand: ["zoo" as const] };
    expect(getStage(toTestMary({ round: 2, me }), NOBODY)).toBe("placing");
  });

  it("puts looking behind before everything else", () => {
    const look = { status: "called" as const, angle: null, endsInMs: 20_000 };
    const me = { calls: [TEST_RECORD], look };
    const game = toTestMary({ phase: "looking", me });
    expect(getStage(game, NOBODY)).toBe("ringing");
    expect(getStage(game, new Set([getRinging(game)!.key]))).toBe("behind");
    expect(
      getStage(
        toTestMary({
          phase: "looking",
          me: { ...me, look: { status: "searching", angle: 180, endsInMs: 1 } },
        }),
        NOBODY,
      ),
    ).toBe("searching");
  });

  it("shows the last round before the end, unless somebody left", () => {
    const me = { calls: [TEST_RECORD] };
    const over = { status: "finished", phase: null } as const;
    expect(
      getStage(toTestMary({ ...over, endReason: "caught", me }), NOBODY),
    ).toBe("reveal");
    expect(
      getStage(toTestMary({ ...over, endReason: "left", me }), NOBODY),
    ).toBe("over");
    expect(
      getStage(
        toTestMary({
          ...over,
          endReason: "caught",
          me: { ...me, seenRound: 1 },
        }),
        NOBODY,
      ),
    ).toBe("over");
  });
});

describe("the state on this phone", () => {
  beforeEach(() => useMaryGames.setState({ entries: {} }));
  const read = () => useMaryGames.getState().entries.room;

  it("never goes back to an older one", () => {
    putMary(toTestMary({ revision: 5, round: 3 }));
    putMary(toTestMary({ revision: 4, round: 2 }));
    expect(read()?.game.round).toBe(3);
    expect(isStale(toTestMary({ revision: 5 }), read()?.game)).toBe(true);
    putMary(toTestMary({ revision: 6, round: 4 }));
    expect(read()?.game.round).toBe(4);
  });

  it("keeps a running game when an old one is closed late", () => {
    putMary(toTestMary({ id: "new" }));
    putMary(toTestMary({ id: "old", revision: 90, status: "cancelled" }));
    expect(read()?.game.id).toBe("new");
    putMary(toTestMary({ id: "new", revision: 2, status: "cancelled" }));
    expect(read()).toBeUndefined();
  });

  it("counts down on the clock of this phone", () => {
    jest.spyOn(Date, "now").mockReturnValue(1_000);
    putMary(toTestMary({ endsInMs: 5_000 }));
    jest.restoreAllMocks();
    expect(read()).toMatchObject({ endsAt: 6_000, lookEndsAt: null });
  });
});

it("is quiet at night, only in the slow pace and only when wanted", () => {
  const at = (hour: number) => new Date(2026, 11, 26, hour, 30);
  expect([22, 23, 0, 6, 7, 12].map((hour) => isQuietHour(at(hour)))).toEqual([
    false,
    true,
    true,
    true,
    false,
    false,
  ]);
  expect(isSilenced("slow", at(2))).toBe(true);
  expect(isSilenced("live", at(2))).toBe(false);
  useMarySettings.getState().actions.setQuietHours(false);
  expect(isSilenced("slow", at(2))).toBe(false);
  useMarySettings.getState().actions.setQuietHours(true);
});

it("joins what was recognized in pieces, the most likely first", () => {
  expect(joinHeard([])).toEqual([]);
  expect(joinHeard([["もしもし 私メリー"], ["今 駅にいるの"], []])).toEqual([
    "もしもし 私メリー 今 駅にいるの",
  ]);
  const many = joinHeard([
    ["a", "b", "c", "d", "e"],
    ["1", "2", "3", "4", "5"],
  ]);
  expect(many).toHaveLength(8);
  expect(many.slice(0, 3)).toEqual(["a 1", "a 2", "b 1"]);
});

it("writes the time that is left", () => {
  expect(getTimeLeft(9)).toEqual({ unit: "clock", text: "0:09" });
  expect(getTimeLeft(75)).toEqual({ unit: "clock", text: "1:15" });
  expect(getTimeLeft(1_800)).toEqual({ unit: "minutes", count: 30 });
  expect(getTimeLeft(43_000)).toEqual({ unit: "hours", count: 12 });
});
