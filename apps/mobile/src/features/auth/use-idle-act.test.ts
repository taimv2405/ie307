import { act, renderHook } from "@testing-library/react-native";
import { Keyboard } from "react-native";

import { ACT_MS } from "./components/idle-acts";
import { BORED_AFTER_MS, useIdleAct } from "./use-idle-act";

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

/** `chances` are what Math.random comes up with, one after the other. */
async function setup(...chances: number[]) {
  const { result, rerender } = await renderHook(
    (enabled: boolean) => useIdleAct(enabled),
    { initialProps: true },
  );
  // Rendering for the first time takes a random number, too.
  const random = jest.spyOn(Math, "random").mockReturnValue(0.9);
  for (const chance of chances) random.mockReturnValueOnce(chance);
  return {
    act: () => result.current.act,
    stir: () => act(async () => result.current.stir()),
    enable: (enabled: boolean) => rerender(enabled),
    wait: (ms: number) => act(async () => jest.advanceTimersByTime(ms)),
  };
}

test("does something after ten seconds, and stops when it is done", async () => {
  const dragon = await setup(0.1);
  await dragon.wait(BORED_AFTER_MS - 1);
  expect(dragon.act()).toBeNull();
  await dragon.wait(1);
  expect(dragon.act()).toBe("grooming");

  await dragon.wait(ACT_MS.grooming - 1);
  expect(dragon.act()).toBe("grooming");
  await dragon.wait(1);
  expect(dragon.act()).toBeNull();
});

test("mostly does something else the next time", async () => {
  const dragon = await setup(0.1, 0.9, 0.9, 0.1);
  const acts = [];
  for (let i = 0; i < 4; i++) {
    await dragon.wait(BORED_AFTER_MS);
    acts.push(dragon.act());
    await dragon.wait(ACT_MS.reading);
  }
  expect(acts).toEqual(["grooming", "reading", "grooming", "grooming"]);
});

test("stops as soon as someone does something, and waits again", async () => {
  const dragon = await setup();
  await dragon.wait(BORED_AFTER_MS + 500);
  expect(dragon.act()).toBe("reading");
  await dragon.stir();
  expect(dragon.act()).toBeNull();

  await dragon.wait(BORED_AFTER_MS - 1);
  await dragon.stir();
  await dragon.wait(BORED_AFTER_MS - 1);
  expect(dragon.act()).toBeNull();
  await dragon.wait(1);
  expect(dragon.act()).not.toBeNull();
});

test("is not bored while someone may be typing", async () => {
  const keyboard = jest.spyOn(Keyboard, "isVisible").mockReturnValue(true);
  const dragon = await setup();
  await dragon.wait(BORED_AFTER_MS * 3);
  expect(dragon.act()).toBeNull();
  keyboard.mockReturnValue(false);
  await dragon.wait(BORED_AFTER_MS);
  expect(dragon.act()).not.toBeNull();
});

test("starts from the beginning after having had something else to do", async () => {
  const dragon = await setup();
  await dragon.wait(BORED_AFTER_MS);
  await dragon.enable(false);
  expect(dragon.act()).toBeNull();
  await dragon.wait(BORED_AFTER_MS * 2);

  await dragon.enable(true);
  expect(dragon.act()).toBeNull();
  await dragon.wait(BORED_AFTER_MS);
  expect(dragon.act()).not.toBeNull();
});
