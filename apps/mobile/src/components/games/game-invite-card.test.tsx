import type { GameState } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { answerGameInvite } from "@/lib/games/games-api";
import i18n from "@/lib/i18n";

import { GameInviteCard } from "./game-invite-card";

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
jest.mock("@/components/toast", () => ({ showErrorToast: jest.fn() }));
jest.mock("@/lib/games/games-api");

const invitation: GameState = {
  id: "game",
  roomId: "room",
  kind: "stones",
  revision: 1,
  status: "invited",
  invitedById: 2,
  players: [
    { id: 1, level: "N5", score: 0, lives: 0, hints: 0 },
    { id: 2, level: "N5", score: 0, lives: 0, hints: 0 },
  ],
  endsInMs: 60_000,
  turnMs: 60_000,
  winnerId: null,
  endReason: null,
  shiritori: null,
  hunt: null,
  stones: null,
  karuta: null,
  rally: null,
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { gcTime: Infinity },
    mutations: { gcTime: Infinity },
  },
});

const show = () =>
  render(
    <QueryClientProvider client={queryClient}>
      <GameInviteCard
        game={invitation}
        endsAt={null}
        myUserId={1}
        partnerName="Yuki"
      />
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(answerGameInvite).mockResolvedValue(invitation);
});

it("says in English that stone tablets need Vietnamese, but lets them play", async () => {
  await i18n.changeLanguage("en");
  await show();
  expect(screen.getByTestId("game-needs-vietnamese")).toBeTruthy();
  await fireEvent.press(screen.getByTestId("game-accept"));
  expect(answerGameInvite).toHaveBeenCalledWith("room", true);
});

it("needs no such line in Vietnamese", async () => {
  await i18n.changeLanguage("vi");
  await show();
  expect(screen.queryByTestId("game-needs-vietnamese")).toBeNull();
});
