import type { TodayAction, TodayState } from "@ie307/contracts";

import { ApiError } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";

import { EMPTY_TODAY } from "./apply-action";
import { syncToday } from "./sync-today";
import { postSync } from "./today-api";
import { getAccountKey, selectAccount, useTodayStore } from "./today-store";

jest.mock("./today-api", () => ({ postSync: jest.fn() }));
const post = jest.mocked(postSync);

const KEY = getAccountKey("1", "en");

function markUsed(phraseId: string): TodayAction {
  return { type: "setUsed", phraseId, used: true, date: "2026-12-23" };
}

function answer(...usedPhraseIds: string[]): TodayState {
  return { ...EMPTY_TODAY, usedPhraseIds };
}

const enqueue = (id: string, key = KEY) =>
  useTodayStore.getState().actions.enqueue(key, markUsed(id));
const getAccount = (key = KEY) => selectAccount(key)(useTodayStore.getState());

function signIn(id: string) {
  useAuthStore.setState({
    user: {
      id,
      email: "a@example.com",
      name: "A",
      role: "learner",
      provider: "email",
      avatarUrl: null,
    },
  });
}

beforeEach(() => {
  post.mockReset();
  useTodayStore.setState({ accounts: {} });
  signIn("1");
});

it("sends what is pending and keeps the answer", async () => {
  enqueue("a");
  post.mockResolvedValue(answer("a"));
  await syncToday("1", "en");

  expect(post).toHaveBeenCalledWith({
    language: "en",
    actions: [markUsed("a")],
  });
  expect(getAccount()).toEqual({ state: answer("a"), pending: [] });
});

it("keeps everything when the server cannot be reached", async () => {
  enqueue("a");
  post.mockRejectedValue(new TypeError("Network request failed"));
  await expect(syncToday("1", "en")).rejects.toThrow("Network");

  expect(getAccount().pending).toEqual([markUsed("a")]);
});

it("sends what was added while a request was on its way", async () => {
  enqueue("a");
  post.mockImplementationOnce(async () => {
    enqueue("b");
    return answer("a");
  });
  post.mockResolvedValueOnce(answer("a", "b"));
  await Promise.all([syncToday("1", "en"), syncToday("1", "en")]);

  expect(post.mock.calls.map(([body]) => body.actions)).toEqual([
    [markUsed("a")],
    [markUsed("b")],
  ]);
  expect(getAccount()).toEqual({ state: answer("a", "b"), pending: [] });
});

it("drops actions the server refuses, so later ones get through", async () => {
  jest.spyOn(console, "error").mockImplementationOnce(() => {});
  enqueue("bad");
  post.mockRejectedValueOnce(new ApiError(400, "Bad request"));
  post.mockResolvedValueOnce(answer());
  await syncToday("1", "en");

  expect(getAccount()).toEqual({ state: answer(), pending: [] });
});

it("never sends one learner's actions as another", async () => {
  enqueue("a");
  signIn("2");
  await syncToday("1", "en");

  expect(post).not.toHaveBeenCalled();
  expect(getAccount().pending).toHaveLength(1);
});

it("keeps the actions around the one the server refuses", async () => {
  jest.spyOn(console, "error").mockImplementationOnce(() => {});
  enqueue("a");
  enqueue("bad");
  enqueue("b");
  const saved: string[] = [];
  post.mockImplementation(async ({ actions }) => {
    const ids = actions.map((action) =>
      action.type === "setUsed" ? action.phraseId : "",
    );
    if (ids.includes("bad")) {
      throw new ApiError(400, "Bad request");
    }
    saved.push(...ids);
    return answer(...saved);
  });
  await syncToday("1", "en");

  expect(getAccount()).toEqual({ state: answer("a", "b"), pending: [] });
});
