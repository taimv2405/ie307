import { act, renderHook, waitFor } from "@testing-library/react-native";

import {
  getSpeakingGroups,
  getSpeakingPhrases,
  getSpeakingTopics,
} from "./speaking-catalog-api";
import { useSpeakingCatalog } from "./use-speaking-catalog";

jest.mock("./speaking-catalog-api", () => ({
  getSpeakingGroups: jest.fn(),
  getSpeakingTopics: jest.fn(),
  getSpeakingPhrases: jest.fn(),
}));

const group = { id: "a", nameEn: "A", nameVi: "A", sortOrder: 1 };
const topic = { ...group, id: "topic-a", groupId: "a" };

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getSpeakingGroups).mockResolvedValue([group]);
  jest.mocked(getSpeakingTopics).mockResolvedValue([topic]);
  jest.mocked(getSpeakingPhrases).mockResolvedValue([]);
});

it("loads only groups initially and loads children on demand", async () => {
  const { result } = await renderHook(useSpeakingCatalog);
  await waitFor(() => expect(result.current.groups.data).toEqual([group]));
  expect(getSpeakingTopics).not.toHaveBeenCalled();
  expect(getSpeakingPhrases).not.toHaveBeenCalled();
  await act(() => result.current.selectGroup("a"));
  await waitFor(() => expect(result.current.topics.data).toEqual([topic]));
  await act(() => result.current.selectTopic("topic-a"));
  await waitFor(() => expect(result.current.phrases.loading).toBe(false));
  expect(getSpeakingPhrases).toHaveBeenCalledWith("topic-a", expect.anything());
  await act(() => result.current.selectGroup(null));
  expect(result.current.topicId).toBeNull();
  expect(result.current.topics.data).toEqual([]);
  expect(result.current.phrases.data).toEqual([]);
});

it("aborts an old request and ignores its late response", async () => {
  let resolveOld!: (value: (typeof topic)[]) => void;
  jest.mocked(getSpeakingTopics).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveOld = resolve;
      }),
  );
  const next = { ...topic, id: "topic-b", groupId: "b" };
  jest.mocked(getSpeakingTopics).mockResolvedValueOnce([next]);
  const { result } = await renderHook(useSpeakingCatalog);
  await act(() => result.current.selectGroup("a"));
  const signal = jest.mocked(getSpeakingTopics).mock.calls[0][1];
  await act(() => result.current.selectGroup("b"));
  expect(signal?.aborted).toBe(true);
  await waitFor(() => expect(result.current.topics.data).toEqual([next]));
  await act(async () => {
    resolveOld([topic]);
  });
  expect(result.current.topics.data).toEqual([next]);
});

it("does not reuse stale A data after A to B to A", async () => {
  const pending = new Promise<(typeof topic)[]>(() => {});
  jest
    .mocked(getSpeakingTopics)
    .mockResolvedValueOnce([topic])
    .mockReturnValueOnce(pending)
    .mockReturnValueOnce(pending);
  const { result } = await renderHook(useSpeakingCatalog);
  await act(() => result.current.selectGroup("a"));
  await waitFor(() => expect(result.current.topics.data).toEqual([topic]));
  await act(() => result.current.selectGroup("b"));
  await act(() => result.current.selectGroup("a"));
  expect(result.current.topics.data).toEqual([]);
  expect(result.current.topics.loading).toBe(true);
});

it("exposes request errors and retries", async () => {
  jest.mocked(getSpeakingGroups).mockRejectedValueOnce(new Error("offline"));
  const { result } = await renderHook(useSpeakingCatalog);
  await waitFor(() => expect(result.current.groups.error).toBe(true));
  await act(() => result.current.groups.retry());
  await waitFor(() => expect(result.current.groups.data).toEqual([group]));
  expect(result.current.groups.error).toBe(false);
});
