import { act, renderHook } from "@testing-library/react-native";

import { DIZZY_MS, useDizzySpell } from "./use-dizzy-spell";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

async function setup() {
  const { result } = await renderHook(() => useDizzySpell());
  return {
    dizzy: () => result.current.dizzy,
    bump: async (times: number) => {
      for (let i = 0; i < times; i++) {
        await act(async () => result.current.countBump());
      }
    },
    wait: (ms: number) => act(async () => jest.advanceTimersByTime(ms)),
  };
}

test("the tenth bump makes the dragon dizzy", async () => {
  const dragon = await setup();
  await dragon.bump(9);
  expect(dragon.dizzy()).toBe(false);
  await dragon.bump(1);
  expect(dragon.dizzy()).toBe(true);
});

test("it recovers, and takes ten more bumps to get dizzy again", async () => {
  const dragon = await setup();
  await dragon.bump(10);
  await dragon.wait(DIZZY_MS - 1);
  expect(dragon.dizzy()).toBe(true);
  await dragon.wait(1);
  expect(dragon.dizzy()).toBe(false);

  await dragon.bump(9);
  expect(dragon.dizzy()).toBe(false);
  await dragon.bump(1);
  expect(dragon.dizzy()).toBe(true);
});

test("what hits it while it is dizzy does not count", async () => {
  const dragon = await setup();
  await dragon.bump(10);
  await dragon.bump(9);
  await dragon.wait(DIZZY_MS);
  expect(dragon.dizzy()).toBe(false);

  await dragon.bump(9);
  expect(dragon.dizzy()).toBe(false);
});
