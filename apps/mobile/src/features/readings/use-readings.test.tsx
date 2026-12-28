import type { Reading } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react-native";
import type { ReactNode } from "react";

import { ApiError } from "@/lib/api";
import { type AuthUser, useAuthStore } from "@/lib/auth";
import { authorizedFetch } from "@/lib/auth/auth-api";
import { authorizedRequest } from "@/lib/auth/authorized-request";

import { StudyReadingsSection } from "./components/study-readings-section";
import { preloadReadings } from "./preload-readings";
import { MAX_SAVED_READINGS, useSavedReadingsStore } from "./saved-readings";
import {
  getSavedWords,
  MAX_CHARACTERS_WITH_WORDS,
  pickSentences,
} from "./saved-words";
import { useDeleteReading, useReading, useReadings } from "./use-readings";

jest.mock("@/lib/auth/authorized-request", () => ({
  authorizedRequest: jest.fn(),
}));
jest.mock("@/lib/auth/auth-api", () => ({ authorizedFetch: jest.fn() }));
jest.mock("sonner-native", () => ({ toast: {}, Toaster: () => null }));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);

const createdAt = "2026-12-12T10:40:00.000Z";
const toReading = (id: number): Reading => ({
  id,
  title: `Reading ${id}`,
  createdAt,
  sentences: [{ id: id * 10, sortOrder: 0, text: "はしで食べる。" }],
});
const toSummary = (id: number) => ({
  id,
  title: `Reading ${id}`,
  createdAt,
  sentenceCount: 1,
  preview: "はしで食べる。",
});

const TOKENS = [
  { start: 0, pieces: [{ text: "はしで食べる。", reading: null }], words: [] },
];

function goOnline(ids: number[]) {
  jest.mocked(authorizedRequest).mockImplementation(async (path, _, init) => {
    if (path === "/readings") return ids.map(toSummary);
    if (path === "/sentences/words") {
      const asked: { ids: number[] } = JSON.parse(String(init?.body));
      return { sentences: asked.ids.map((id) => ({ id, tokens: TOKENS })) };
    }
    const id = Number(path.split("/").at(-1));
    if (!ids.includes(id)) throw new ApiError(404, "gone");
    return toReading(id);
  });
}

function goOffline() {
  jest.mocked(authorizedRequest).mockRejectedValue(new TypeError("offline"));
}

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity, retry: false },
      mutations: { gcTime: Infinity },
    },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

const openList = () =>
  renderHook(() => useReadings(), { wrapper: createWrapper() });
const openReading = (id: number) =>
  renderHook(() => useReading(id), { wrapper: createWrapper() });

beforeEach(() => {
  jest.mocked(authorizedRequest).mockReset();
  const user = { id: "1", name: "A" } as AuthUser;
  useAuthStore.setState({ user });
  useSavedReadingsStore.setState({ list: null, opened: [] });
});

it("opens the list and its readings offline", async () => {
  goOnline([1, 2]);
  const list = await openList();
  await waitFor(() => expect(list.result.current.data).toHaveLength(2));
  const reading = await openReading(1);
  await waitFor(() =>
    expect(reading.result.current.data).toEqual(toReading(1)),
  );

  await preloadReadings("1");

  goOffline();
  await render(<StudyReadingsSection query="" />, {
    wrapper: createWrapper(),
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(screen.getByText("Reading 1")).toBeOnTheScreen();
  expect(screen.getByText("Reading 2")).toBeOnTheScreen();

  const again = await openReading(1);
  await waitFor(() => expect(again.result.current.isError).toBe(true));
  expect(again.result.current.data).toEqual(toReading(1));

  const unopened = await openReading(2);
  await waitFor(() => expect(unopened.result.current.isError).toBe(true));
  expect(unopened.result.current.data).toEqual(toReading(2));

  const unknown = await openReading(3);
  await waitFor(() => expect(unknown.result.current.isError).toBe(true));
  expect(unknown.result.current.data).toBeUndefined();
});

it("forgets a reading that was deleted here", async () => {
  goOnline([1]);
  const reading = await openReading(1);
  await waitFor(() => expect(reading.result.current.data).toBeTruthy());
  await reading.unmount();

  jest.mocked(authorizedFetch).mockResolvedValue({ ok: true } as Response);
  const remove = await renderHook(() => useDeleteReading(), {
    wrapper: createWrapper(),
  });
  await act(() => remove.result.current.mutateAsync(1));
  expect(useSavedReadingsStore.getState().opened).toEqual([]);
});

it("forgets readings that were deleted on another device", async () => {
  const { actions } = useSavedReadingsStore.getState();
  actions.saveOpened(toReading(1));
  actions.saveOpened(toReading(2));

  goOnline([2]);
  const gone = await openReading(1);
  await waitFor(() => expect(gone.result.current.data).toBeNull());
  expect(useSavedReadingsStore.getState().opened).toEqual([toReading(2)]);

  goOnline([]);
  const list = await openList();
  await waitFor(() => expect(list.result.current.data).toEqual([]));
  expect(useSavedReadingsStore.getState().opened).toEqual([]);
});

it("keeps only the readings that were opened last", () => {
  const { actions } = useSavedReadingsStore.getState();
  for (let id = 1; id <= MAX_SAVED_READINGS + 1; id++) {
    actions.saveOpened(toReading(id));
  }
  actions.saveOpened(toReading(2));
  const ids = useSavedReadingsStore.getState().opened.map(({ id }) => id);
  expect(ids).toHaveLength(MAX_SAVED_READINGS);
  expect(ids[0]).toBe(2);
  expect(ids).not.toContain(1);
});

it("loads words ahead once, and forgets those of deleted readings", async () => {
  const { actions } = useSavedReadingsStore.getState();
  goOnline([1, 2]);
  actions.saveList([1, 2].map(toSummary));
  await preloadReadings("1");
  expect(getSavedWords("1", 10)).toEqual({ tokens: TOKENS });
  expect(getSavedWords("1", 20)).toEqual({ tokens: TOKENS });
  expect(getSavedWords("2", 10)).toBeUndefined();

  jest.mocked(authorizedRequest).mockClear();
  await preloadReadings("1");
  expect(authorizedRequest).not.toHaveBeenCalled();

  actions.saveList([toSummary(2)]);
  await preloadReadings("1");
  expect(getSavedWords("1", 10)).toBeUndefined();
  expect(getSavedWords("1", 20)).toEqual({ tokens: TOKENS });
});

it("does not replace opened readings with ones loaded ahead", async () => {
  const { actions } = useSavedReadingsStore.getState();
  const ids = Array.from({ length: MAX_SAVED_READINGS + 5 }, (_, i) => i + 1);
  goOnline(ids);
  actions.saveOpened(toReading(MAX_SAVED_READINGS + 5));
  actions.saveList(ids.map(toSummary));
  await preloadReadings("1");

  const saved = useSavedReadingsStore.getState().opened.map(({ id }) => id);
  expect(saved).toEqual([
    MAX_SAVED_READINGS + 5,
    ...ids.slice(0, MAX_SAVED_READINGS - 1),
  ]);
});

it("stops loading ahead when the learner changes accounts", async () => {
  useSavedReadingsStore.getState().actions.saveList([1, 2].map(toSummary));
  jest.mocked(authorizedRequest).mockImplementation(async () => {
    useAuthStore.setState({ user: { id: "9", name: "B" } as AuthUser });
    return toReading(1);
  });
  await preloadReadings("1");
  expect(authorizedRequest).toHaveBeenCalledTimes(1);
  expect(useSavedReadingsStore.getState().opened).toEqual([]);
});

it("picks sentences of the first readings that fit", () => {
  const withText = (id: number, text: string): Reading => ({
    ...toReading(id),
    sentences: [
      { id: id * 10, sortOrder: 0, text },
      { id: id * 10 + 1, sortOrder: 1, text: "English." },
    ],
  });
  const long = "あ".repeat(MAX_CHARACTERS_WITH_WORDS - 10);
  expect(
    pickSentences([
      withText(1, long),
      withText(2, "あ".repeat(11)),
      withText(3, "あ".repeat(10)),
    ]),
  ).toEqual([10, 30]);
});
