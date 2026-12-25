import type { MaryState } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import i18n from "@/lib/i18n";
import { fetchRoomMary, inviteToMary } from "@/lib/mary/mary-api";
import { putMary, useMaryGames } from "@/lib/mary/mary-games";
import { TEST_RECORD, toTestMary } from "@/lib/mary/test-mary";

import { MaryChatBar } from "./mary-chat-bar";
import { MarySheetCard } from "./mary-sheet-card";

jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  cubicBezier: () => "ease",
  useReducedMotion: () => true,
}));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("expo-router", () => ({
  router: { push: jest.fn() },
  useIsFocused: () => true,
}));
jest.mock("@/lib/auth", () => ({ useAuthUser: () => ({ id: "1" }) }));
jest.mock("@/components/toast", () => ({ showErrorToast: jest.fn() }));
jest.mock("@/lib/mary/mary-api");

const onClose = jest.fn();
let queryClient: QueryClient;

async function show(game: MaryState | null) {
  jest.mocked(fetchRoomMary).mockResolvedValue({ game });
  queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retry: false } },
  });
  await render(
    <QueryClientProvider client={queryClient}>
      <MaryChatBar roomId="room" partnerName="Kenji" />
      <MarySheetCard roomId="room" onClose={onClose} />
    </QueryClientProvider>,
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
}

beforeEach(async () => {
  jest.clearAllMocks();
  useMaryGames.setState({ entries: {} });
  await i18n.changeLanguage("en");
});
afterEach(() => queryClient.clear());

it("invites with the chosen pace and caller", async () => {
  await show(null);
  expect(screen.queryByTestId("mary-bar")).toBeNull();
  jest
    .mocked(inviteToMary)
    .mockResolvedValue(toTestMary({ status: "invited", phase: null }));
  await fireEvent.press(screen.getByTestId("haunting-cat"));
  await fireEvent.press(screen.getByTestId("mary-invite-slow"));
  expect(inviteToMary).toHaveBeenCalledWith("room", {
    pace: "slow",
    haunting: "cat",
  });
  expect(onClose).toHaveBeenCalled();
  expect(screen.getByText("Waiting for Kenji to accept…")).toBeTruthy();
});

it("opens the game once when the invitation is accepted", async () => {
  await show(toTestMary({ status: "invited", phase: null }));
  await act(() => putMary(toTestMary({ revision: 2 })));
  await act(() => putMary(toTestMary({ revision: 3, round: 2 })));
  expect(router.push).toHaveBeenCalledTimes(1);
});

it("says how close she is and what to do", async () => {
  await show(
    toTestMary({
      me: { distance: 2, hand: ["zoo"] },
      partner: { distance: 4 },
    }),
  );
  expect(screen.getByText("Your turn to call Kenji")).toBeTruthy();
  expect(screen.getByText("2 steps from you · 4 from Kenji")).toBeTruthy();
  expect(router.push).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId("mary-bar"));
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId("mary-open")).toBeTruthy();
});

it("keeps the result until it has been seen", async () => {
  const over = toTestMary({
    status: "finished",
    phase: null,
    endReason: "farther",
    me: { calls: [TEST_RECORD], seenRound: 1 },
  });
  await show(over);
  expect(screen.getByTestId("mary-bar-over")).toBeTruthy();
  await act(() =>
    putMary({ ...over, revision: 2, me: { ...over.me, hasSeenEnd: true } }),
  );
  expect(screen.queryByTestId("mary-bar")).toBeNull();
});
