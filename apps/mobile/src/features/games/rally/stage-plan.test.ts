import {
  attachRally,
  createRallySentence,
  listRallyPieces,
  RALLY_PUPPETS,
  RALLY_VERBS,
  type RallySentence,
} from "@ie307/contracts";

import {
  findPuppet,
  getCurve,
  getSpots,
  placeLabels,
  planPlay,
} from "./stage-plan";
import { toPlaySteps } from "./to-play-steps";

const SIZES = [
  { width: 365, height: 300 },
  { width: 365, height: 170 },
  { width: 320, height: 230 },
  { width: 365, height: 420 },
];

function listSentences(): RallySentence[] {
  const plain = RALLY_VERBS.map((verb) =>
    createRallySentence(verb, "cat", "fish"),
  );
  const longer = plain.flatMap((sentence) =>
    listRallyPieces(sentence).map((piece) => attachRally(sentence, piece)),
  );
  const longest = longer.flatMap((sentence) =>
    listRallyPieces(sentence)
      .filter(({ type }) => type !== "modifier")
      .map((piece) => attachRally(sentence, piece)),
  );
  return [...plain, ...longer, ...longest];
}

it.each(SIZES)(
  "keeps every puppet apart and on a stage of $width×$height",
  (size) => {
    const spots = getSpots(size);
    for (const [index, puppet] of RALLY_PUPPETS.entries()) {
      const { x, y, width, height } = spots[puppet];
      expect(x - width / 2).toBeGreaterThanOrEqual(0);
      expect(x + width / 2).toBeLessThanOrEqual(size.width);
      expect(y - height / 2).toBeGreaterThanOrEqual(0);
      expect(y + height / 2).toBeLessThanOrEqual(size.height);
      const places = RALLY_PUPPETS.map((other) => spots[other]);
      expect(findPuppet(places, x, y, 34)).toBe(index);
    }
  },
);

it("keeps the labels of arrows apart", () => {
  const size = SIZES[0];
  const spots = getSpots(size);
  const curve = getCurve(spots.oni, spots.redFish, size);
  const [first, second, third] = placeLabels(
    [curve, getCurve(spots.redFish, spots.oni, size), curve],
    size,
  );
  expect(Math.hypot(first.x - second.x, first.y - second.y)).toBeGreaterThan(
    40,
  );
  expect(first).not.toEqual(third);
});

it("plays every sentence on the stage and in time", () => {
  let longest = 0;
  const problems: string[] = [];
  for (const sentence of listSentences()) {
    const steps = toPlaySteps(sentence);
    for (const size of SIZES.slice(0, 2)) {
      const spots = getSpots(size);
      const { ms, tracks, effects } = planPlay(steps, size);
      const check = (isFine: boolean, problem: string) => {
        if (!isFine) problems.push(`${JSON.stringify(steps)}: ${problem}`);
      };
      longest = Math.max(longest, ms);
      for (const { from, to } of steps) {
        check(!!tracks[from] && !!tracks[to], "a puppet stands still");
      }
      for (const puppet of RALLY_PUPPETS) {
        const track = tracks[puppet] ?? [];
        track.forEach(({ at, x }, index) => {
          check(index === 0 || at > track[index - 1].at, "time goes back");
          const place = spots[puppet].x + x;
          check(place > 0 && place < size.width, `${puppet} leaves the stage`);
        });
        const end = track.at(-1);
        check(
          !end || (end.at === ms && end.x === 0 && end.opacity === 1),
          `${puppet} does not come back`,
        );
      }
      for (const { kind, from, to, x } of effects) {
        check(to > from && to <= ms, `${kind} is out of time`);
        check(x > 0 && x < size.width, `${kind} is off the stage`);
      }
    }
  }
  expect(problems.slice(0, 5)).toEqual([]);
  expect(longest).toBeLessThan(8_400);
});
