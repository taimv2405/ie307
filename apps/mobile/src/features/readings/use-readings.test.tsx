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
import { MAX_SAVED_READINGS, useSavedReadingsStore } from "./saved-readings";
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

function goOnline(ids: number[]) {
  jest.mocked(authorizedRequest).mockImplementation(async (path) => {
    if (path === "/readings") return ids.map(toSummary);
    const id = Number(path.split("/").at(-1));
    if (!ids.includes(id)) throw new ApiError(404, "gone");
    return toReading(id);
  });
}

function goOffline() {
  jest.mocked(authorizedRequest).mockRejectedValue(new TypeError("offline"));
}

/** With an empty cache, like after the app was closed. */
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
  const user = { id: "1", name: "A" } as AuthUser;
  useAuthStore.setState({ user });
  useSavedReadingsStore.setState({ list: null, opened: [] });
});

it("opens the list and the readings that were opened before offline", async () => {
  goOnline([1, 2]);
  const list = await openList();
  await waitFor(() => expect(list.result.current.data).toHaveLength(2));
  const reading = await openReading(1);
  await waitFor(() =>
    expect(reading.result.current.data).toEqual(toReading(1)),
  );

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
  expect(unopened.result.current.data).toBeUndefined();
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
