import { dragonMood } from "./dragon-mood";

const password = { focused: false, visible: false, typed: false };

test("the dragon covers its eyes while a hidden password is typed", () => {
  expect(dragonMood(password)).toBe("watching");
  expect(dragonMood({ ...password, focused: true })).toBe("hiding");
  expect(dragonMood({ ...password, typed: true })).toBe("watching");
});

test("the dragon looks out when the password is shown", () => {
  const shown = { ...password, visible: true };
  expect(dragonMood({ ...shown, focused: true })).toBe("peeking");
  expect(dragonMood({ ...shown, typed: true })).toBe("peeking");
  expect(dragonMood(shown)).toBe("watching");
});
