import type { ClimbResponse } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { type AuthUser, useAuthStore } from "@/lib/auth";

import { fetchClimb } from "./climb-api";
import { getSavedClimb, saveClimb } from "./saved-climb";
import { refreshClimb, useClimb } from "./use-climb";

jest.mock("./climb-api", () => ({ fetchClimb: jest.fn() }));

const CLIMB: ClimbResponse = {
  floor: "fuji",
  points: 40,
  total: 40,
  floors: [{ floor: "fuji", points: 40, isCleared: false }],
  lanterns: { duel: 0, study: 0, bond: 0 },
  week: { points: 40, rank: 1, endsAt: "2026-12-28T00:00:00.000Z" },
  climbers: [],
  bridge: null,
};

function signIn(id: string) {
  const user: AuthUser = {
    id,
    email: `${id}@example.com`,
    name: id,
    role: "learner",
    provider: "email",
    avatarUrl: null,
    bio: null,
    jlptLevel: "N5",
    city: null,
    look: null,
    interests: [],
    hideCity: false,
    hideOnline: false,
    hasPassword: true,
    needsSetup: false,
  };
  useAuthStore.setState({ user });
}

/** With an empty cache, like after the app was closed. */
function openApp() {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retryDelay: 0 } },
  });
  return renderHook(() => ({ ...useClimb(), client }), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

beforeEach(() => jest.mocked(fetchClimb).mockReset());

it("shows the last climb when the app opens without a connection", async () => {
  signIn("1");
  jest.mocked(fetchClimb).mockResolvedValue(CLIMB);
  const online = await openApp();
  await waitFor(() => expect(online.result.current.data).toEqual(CLIMB));
  await online.unmount();

  jest.mocked(fetchClimb).mockRejectedValue(new TypeError("offline"));
  const offline = await openApp();
  expect(offline.result.current.data).toEqual(CLIMB);
  await waitFor(() => expect(offline.result.current.isError).toBe(true));
  expect(offline.result.current.data).toEqual(CLIMB);
});

it("replaces the saved climb once the new one is here", async () => {
  signIn("2");
  jest.mocked(fetchClimb).mockResolvedValue(CLIMB);
  const first = await openApp();
  await waitFor(() => expect(first.result.current.data).toEqual(CLIMB));
  await first.unmount();

  const newer = { ...CLIMB, points: 90 };
  jest.mocked(fetchClimb).mockResolvedValue(newer);
  const second = await openApp();
  await waitFor(() => expect(second.result.current.data).toEqual(newer));
});

it("never shows the climb of another account", async () => {
  signIn("3");
  let answer: (climb: ClimbResponse) => void = () => {};
  jest.mocked(fetchClimb).mockReturnValueOnce(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  const first = await openApp();

  jest.mocked(fetchClimb).mockRejectedValue(new TypeError("offline"));
  await act(async () => signIn("4"));
  await act(async () => answer(CLIMB));
  await first.unmount();

  const second = await openApp();
  await waitFor(() => expect(second.result.current.isError).toBe(true));
  expect(second.result.current.data).toBeUndefined();
});

it("does not save an old answer over a newer one", async () => {
  signIn("5");
  saveClimb("5", CLIMB);
  let answerLate = () => {};
  jest.mocked(fetchClimb).mockImplementationOnce(
    (signal) =>
      new Promise((resolve, reject) => {
        signal?.addEventListener("abort", () => reject(new Error("aborted")));
        answerLate = () => resolve(CLIMB);
      }),
  );
  const { result } = await openApp();

  const newer = { ...CLIMB, points: 90 };
  jest.mocked(fetchClimb).mockResolvedValue(newer);
  await act(() => refreshClimb(result.current.client));
  await act(async () => answerLate());
  await waitFor(() => expect(result.current.data).toEqual(newer));
  expect(getSavedClimb("5")).toEqual(newer);
});
