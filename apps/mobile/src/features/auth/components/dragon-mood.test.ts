import { dragonMood } from "./dragon-mood";

test("the dragon covers its eyes unless the password is shown", () => {
  expect(dragonMood({ active: true, visible: false })).toBe("hiding");
  expect(dragonMood({ active: true, visible: true })).toBe("peeking");
});

test("the dragon watches while the password is left alone", () => {
  expect(dragonMood({ active: false, visible: false })).toBe("watching");
  expect(dragonMood({ active: false, visible: true })).toBe("watching");
});
