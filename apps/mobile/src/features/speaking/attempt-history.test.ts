import { openDatabaseSync } from "expo-sqlite";

import {
  clearHistory,
  readHistory,
  recordAttempt,
  summarizeHistory,
  type HistoryRow,
} from "./attempt-history";

jest.mock("expo-sqlite", () => ({ openDatabaseSync: jest.fn() }));

const row: HistoryRow = {
  id: 1,
  stage: "baseline",
  reference: "Hello.",
  provider: "openpronounce",
  reliable: 1,
  overall: 80,
  createdAt: "2026-12-20T00:00:00Z",
};

it("writes null scores and scopes reads and deletes by phrase", () => {
  const runSync = jest.fn();
  const getAllSync = jest.fn().mockReturnValue([row]);
  const execSync = jest.fn();
  jest
    .mocked(openDatabaseSync)
    .mockReturnValue({ runSync, getAllSync, execSync } as unknown as ReturnType<
      typeof openDatabaseSync
    >);
  recordAttempt("hello", "word", "Hello", {
    provider: "openpronounce",
    reliable: false,
    scores: null,
    transcript: "",
    reasons: [],
    words: [],
  });
  expect(runSync).toHaveBeenCalledWith(
    expect.stringContaining("INSERT"),
    "hello",
    "word",
    "Hello",
    "openpronounce",
    0,
    null,
    expect.any(String),
  );
  expect(readHistory("hello")).toEqual([row]);
  expect(getAllSync).toHaveBeenCalledWith(
    expect.stringContaining("WHERE phraseId = ?"),
    "hello",
  );
  clearHistory("hello");
  expect(runSync).toHaveBeenCalledWith(
    "DELETE FROM attempts WHERE phraseId = ?",
    "hello",
  );
});

describe("history progress", () => {
  it("excludes unreliable, mock, partial and changed references", () => {
    expect(
      summarizeHistory(
        [
          { ...row, overall: 70 },
          { ...row, stage: "word", overall: 100 },
          { ...row, reliable: 0, overall: 99 },
          { ...row, provider: "mock", overall: 98 },
          { ...row, reference: "Different", overall: 97 },
          row,
        ],
        "Hello.",
      ),
    ).toEqual({ count: 2, latest: 70, best: 80 });
  });
  it("does not treat missing scores as zero", () => {
    expect(summarizeHistory([{ ...row, overall: null }], "Hello.")).toEqual({
      count: 0,
      latest: null,
      best: null,
    });
  });
});
