import type { ExamAttemptRecord } from "@ie307/contracts";
import { act, render } from "@testing-library/react-native";
import { AppState } from "react-native";

import { ApiError } from "@/lib/api";
import { useCanEnterApp } from "@/lib/auth";
import { postExamAttempt } from "@/lib/exam/exam-api";
import { useExamProgressStore } from "@/lib/exam/exam-store";
import { queryClient } from "@/lib/query-client";

import { ExamSyncBridge } from "./exam-sync-bridge";

jest.mock("@/lib/auth", () => ({
  ...jest.requireActual("@/lib/auth"),
  useAuthUser: () => ({ id: "1" }),
  useCanEnterApp: jest.fn(),
}));
jest.mock("@/lib/exam/exam-api", () => ({ postExamAttempt: jest.fn() }));

const post = jest.mocked(postExamAttempt);
const offline = new TypeError("Network request failed");
const saved = {} as ExamAttemptRecord;

function finishExam(correct: number) {
  return useExamProgressStore.getState().actions.recordResult({
    level: "N4",
    mode: "mock",
    correct,
    total: 10,
    durationSec: 60,
    wrongIds: ["wrong"],
    correctIds: ["right"],
  });
}

function getUnsent() {
  return useExamProgressStore
    .getState()
    .unsent.map(({ requestId }) => requestId);
}

const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.mocked(useCanEnterApp).mockReturnValue(true);
  jest.spyOn(queryClient, "invalidateQueries").mockResolvedValue();
  useExamProgressStore.setState({
    attempts: [],
    mistakeIds: [],
    correctIds: [],
    unsent: [],
  });
});

afterEach(() => {
  jest.useRealTimers();
});

describe("ExamSyncBridge", () => {
  it("sends an exam as soon as it is finished", async () => {
    post.mockResolvedValue(saved);
    await render(<ExamSyncBridge />);
    expect(post).not.toHaveBeenCalled();

    let attempt = finishExam(8);
    await wait(0);

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      expect.objectContaining({
        requestId: attempt.id,
        completedAt: attempt.completedAt,
        correct: 8,
        wrongQuestionIds: ["wrong"],
        correctQuestionIds: ["right"],
      }),
    );
    expect(getUnsent()).toEqual([]);
    expect(queryClient.invalidateQueries).toHaveBeenCalledTimes(1);

    attempt = finishExam(9);
    await wait(0);
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("keeps exams without a connection and sends them all later", async () => {
    post.mockRejectedValue(offline);
    await render(<ExamSyncBridge />);
    const first = finishExam(1);
    await wait(0);
    const second = finishExam(2);
    await wait(0);
    expect(getUnsent()).toEqual([first.id, second.id]);

    post.mockReset().mockResolvedValue(saved);
    await wait(30_000);
    expect(post.mock.calls.map(([body]) => body.requestId)).toEqual([
      first.id,
      second.id,
    ]);
    expect(getUnsent()).toEqual([]);

    // Nothing is left to try again.
    await wait(120_000);
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("tries again when the learner comes back to the app", async () => {
    let comeBack = () => {};
    jest
      .spyOn(AppState, "addEventListener")
      .mockImplementation((_type, listener) => {
        comeBack = () => (listener as (state: string) => void)("active");
        return { remove: jest.fn() };
      });
    post.mockRejectedValueOnce(offline).mockResolvedValue(saved);
    finishExam(5);
    await render(<ExamSyncBridge />);
    await wait(0);
    expect(getUnsent()).toHaveLength(1);

    await act(() => comeBack());
    await wait(0);
    expect(getUnsent()).toEqual([]);
  });

  it("does not wait forever for a request that hangs", async () => {
    post.mockReturnValueOnce(new Promise(() => {})).mockResolvedValue(saved);
    finishExam(5);
    await render(<ExamSyncBridge />);
    await wait(29_000);
    expect(post).toHaveBeenCalledTimes(1);

    await wait(1_000);
    expect(post).toHaveBeenCalledTimes(2);
    expect(getUnsent()).toEqual([]);
  });

  it("waits out a failing server, but gives up on what it refuses", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    post
      .mockRejectedValueOnce(new ApiError(503, "busy"))
      .mockRejectedValueOnce(new ApiError(400, "refused"))
      .mockResolvedValue(saved);
    const refused = finishExam(3);
    const good = finishExam(4);
    await render(<ExamSyncBridge />);
    await wait(0);
    expect(getUnsent()).toEqual([refused.id, good.id]);

    await wait(30_000);
    expect(post).toHaveBeenLastCalledWith(
      expect.objectContaining({ requestId: good.id }),
    );
    expect(getUnsent()).toEqual([]);
  });

  it("sends nothing before someone is in the app", async () => {
    jest.mocked(useCanEnterApp).mockReturnValue(false);
    finishExam(5);
    await render(<ExamSyncBridge />);
    await wait(60_000);
    expect(post).not.toHaveBeenCalled();
    expect(getUnsent()).toHaveLength(1);
  });
});
