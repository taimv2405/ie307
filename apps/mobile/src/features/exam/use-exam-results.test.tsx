import type { ExamAttemptRecord } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { fetchExamAttempts } from "@/lib/exam/exam-api";
import { useExamProgressStore } from "@/lib/exam/exam-store";

import { useExamResults } from "./use-exam-results";

jest.mock("@/lib/exam/exam-api", () => ({ fetchExamAttempts: jest.fn() }));

function toRecord(id: string, completedAt: string): ExamAttemptRecord {
  return {
    id,
    completedAt,
    level: "N4",
    mode: "mock",
    correct: 5,
    total: 10,
    percentage: 50,
    passed: false,
    durationSec: 60,
  };
}

const sent = toRecord("sent", "2026-12-20T08:00:00.000Z");
const unsent = toRecord("unsent", "2026-12-21T08:00:00.000Z");

async function showAttempts(level: "N4" | "N3") {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  });
  const { result } = await renderHook(() => useExamResults(level), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  await waitFor(() =>
    expect(client.getQueryData(["examAttempts", level])).toBeDefined(),
  );
  return () => result.current.attempts.map(({ id }) => id);
}

beforeEach(() => {
  const { id: requestId, ...request } = unsent;
  useExamProgressStore.setState({
    attempts: [unsent, sent],
    unsent: [
      { ...request, requestId, wrongQuestionIds: [], correctQuestionIds: [] },
    ],
  });
});

describe("useExamResults", () => {
  it("shows an exam the server does not have yet among the others", async () => {
    jest.mocked(fetchExamAttempts).mockResolvedValue({
      attempts: [
        toRecord("3", "2026-12-22T08:00:00.000Z"),
        toRecord("2", sent.completedAt),
      ],
      mistakeIds: [],
      skills: [],
    });
    const getIds = await showAttempts("N4");
    await waitFor(() => expect(getIds()).toEqual(["3", "unsent", "2"]));
  });

  it("leaves it out for another level", async () => {
    jest.mocked(fetchExamAttempts).mockResolvedValue({
      attempts: [{ ...toRecord("7", sent.completedAt), level: "N3" }],
      mistakeIds: [],
      skills: [],
    });
    const getIds = await showAttempts("N3");
    await waitFor(() => expect(getIds()).toEqual(["7"]));
  });
});
