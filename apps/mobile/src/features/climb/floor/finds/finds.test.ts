import { CLIMB_FLOORS, CLIMB_STATIONS, CLIMB_WORDS } from "@ie307/contracts";

import { URASHIMA } from "../urashima";
import { CREATURE_ART } from "./creature-art";
import { LOST_HOOK } from "./lost-hook";
import { SCROLL_PANELS } from "./scroll-panels";
import { getThingSpots, TREASURE_BOX, TREASURES } from "./treasure-art";

/** Fuji has nothing to find, the river a bridge, and two floors a tale. */
const WITHOUT_WORDS = ["fuji", "river", "palace", "dragon"];

it.each(CLIMB_FLOORS.filter((floor) => !WITHOUT_WORDS.includes(floor)))(
  "has a word at every station of %s",
  (floor) => {
    expect(CLIMB_WORDS[floor]).toHaveLength(CLIMB_STATIONS);
  },
);

describe.each([
  ["of Urashima Tarō", URASHIMA],
  ["of the lost hook", LOST_HOOK],
])("the tale %s", (_, tale) => {
  it("has a sentence at every station", () => {
    expect(tale).toHaveLength(CLIMB_STATIONS);
  });

  it("has its readings in kana only", () => {
    for (const { reading } of tale) {
      expect(reading).toMatch(/^[ぁ-んー、。「」 ]+$/);
    }
  });
});

it("has a picture for every sentence of the scroll", () => {
  expect(SCROLL_PANELS).toHaveLength(LOST_HOOK.length);
});

it("has a drawing for every creature", () => {
  expect(Object.keys(CREATURE_ART)).toEqual(
    CLIMB_WORDS.deep?.map(({ text }) => text),
  );
});

describe("the treasures", () => {
  it("show as many things as their counter says", () => {
    const texts = CLIMB_WORDS.ship?.map(({ text }) => text) ?? [];
    expect(Object.keys(TREASURES)).toEqual(texts);
    expect(texts.map((text) => text[0]).join("")).toBe("一二三四五六七八九十");
  });

  it("fit into their picture", () => {
    for (let count = 1; count <= CLIMB_STATIONS; count++) {
      const spots = getThingSpots(count);
      expect(spots).toHaveLength(count);
      for (const { x, y } of spots) {
        expect(x).toBeGreaterThan(10);
        expect(x).toBeLessThan(TREASURE_BOX.width - 10);
        expect(y).toBeGreaterThan(10);
        expect(y).toBeLessThan(TREASURE_BOX.height - 10);
      }
    }
  });
});
