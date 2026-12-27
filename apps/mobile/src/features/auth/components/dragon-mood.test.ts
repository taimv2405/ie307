import { dragonMood } from "./dragon-mood";

test("the dragon covers its eyes unless the password is shown", () => {
  const at = { done: false, active: true };
  expect(dragonMood({ ...at, visible: false })).toBe("hiding");
  expect(dragonMood({ ...at, visible: true })).toBe("peeking");
});

test("the dragon watches while the password is left alone", () => {
  const away = { done: false, active: false };
  expect(dragonMood({ ...away, visible: false })).toBe("watching");
  expect(dragonMood({ ...away, visible: true })).toBe("watching");
});

test("the dragon coils around the card once someone is in", () => {
  expect(dragonMood({ done: true, active: true, visible: false })).toBe(
    "coiled",
  );
});
