import type { TodayAction } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { useAuthStore } from "@/lib/auth";

import { EMPTY_TODAY } from "./apply-action";
import { useTodaySync } from "./index";
import { fetchPhrases, postSync } from "./today-api";
import { getAccountKey, useTodayStore } from "./today-store";

jest.mock("./today-api", () => ({
  fetchPhrases: jest.fn(),
  postSync: jest.fn(),
}));

const KEY = getAccountKey("1", "en");
beforeEach(() => {
  jest.resetAllMocks();
  useAuthStore.setState({
    user: {
      id: "1",
      email: "a@example.com",
      name: "A",
      role: "learner",
      provider: "email",
      avatarUrl: null,
    },
  });
  useTodayStore.setState({
    accounts: { [KEY]: { state: EMPTY_TODAY, pending: [] } },
  });
});

function renderSync() {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retry: false } },
  });
  return renderHook(useTodaySync, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

it("also sends what was done in the language learned before", async () => {
  const OTHER_KEY = getAccountKey("1", "ja");
  const action: TodayAction = {
    type: "review",
    phraseId: "a",
    rating: "good",
    date: "2026-12-24",
  };
  useTodayStore.getState().actions.enqueue(OTHER_KEY, action);
  jest.mocked(fetchPhrases).mockResolvedValue([]);
  jest.mocked(postSync).mockRejectedValue(new TypeError("offline"));
  const { result, unmount } = await renderSync();
  await waitFor(() => expect(result.current.hasUnsent).toBe(true));

  jest.mocked(postSync).mockResolvedValue(EMPTY_TODAY);
  await act(async () => result.current.retry());
  await waitFor(() =>
    expect(postSync).toHaveBeenCalledWith({
      language: "ja",
      actions: [action],
    }),
  );
  await waitFor(() => expect(result.current.hasUnsent).toBe(false));
  await unmount();
});
