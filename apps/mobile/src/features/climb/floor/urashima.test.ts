import { CLIMB_STATIONS, CLIMB_WORDS } from "@ie307/contracts";

import { URASHIMA } from "./urashima";

it("has something to find at every station", () => {
  expect(URASHIMA).toHaveLength(CLIMB_STATIONS);
  expect(CLIMB_WORDS.clouds).toHaveLength(CLIMB_STATIONS);
  expect(CLIMB_WORDS.reef).toHaveLength(CLIMB_STATIONS);
});

it("writes the readings of the tale in kana only", () => {
  for (const { reading } of URASHIMA) {
    expect(reading).toMatch(/^[ぁ-んー、。「」 ]+$/);
  }
});
