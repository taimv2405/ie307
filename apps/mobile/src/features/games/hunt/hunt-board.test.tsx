import type { GameState, HuntState } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { sendHuntPhoto, skipInGame } from "@/lib/games/games-api";
import i18n from "@/lib/i18n";

import { HuntBoard } from "./hunt-board";

// The real one needs its native side.
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  cubicBezier: () => "ease",
  useReducedMotion: () => true,
}));
// Jest cannot load the icons, they only come as ES modules.
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("@/components/toast", () => ({ showErrorToast: jest.fn() }));
jest.mock("@/lib/games/games-api");
jest.mock("@/hooks/use-pronunciation", () => ({
  usePronunciation: () => jest.fn(),
}));
jest.mock("./lazy-hunt-camera", () => {
  const { Pressable } =
    jest.requireActual<typeof import("react-native")>("react-native");
  return {
    LazyHuntCamera: ({ onPhoto }: { onPhoto: (uri: string) => void }) => (
      <Pressable testID="hunt-shutter" onPress={() => onPhoto("file:///a")} />
    ),
  };
});

const ME = 1;

function toGame(changes: Partial<HuntState> = {}): GameState {
  return {
    id: "game",
    roomId: "room",
    kind: "hunt",
    revision: 1,
    status: "playing",
    invitedById: 2,
    players: [
      { id: ME, level: "N5", score: 0, lives: 0, hints: 0 },
      { id: 2, level: "N5", score: 0, lives: 0, hints: 0 },
    ],
    endsInMs: 60_000,
    turnMs: 60_000,
    winnerId: null,
    endReason: null,
    shiritori: null,
    stones: null,
    karuta: null,
    rally: null,
    hunt: {
      round: 2,
      phase: "searching",
      targetId: "umbrella",
      foundById: null,
      skippedByIds: [],
      past: [],
      ...changes,
    },
  };
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { gcTime: Infinity },
    mutations: { gcTime: Infinity },
  },
});

async function show(secondsLeft: number | null, game = toGame()) {
  await render(
    <QueryClientProvider client={queryClient}>
      <HuntBoard
        game={game}
        state={game.hunt!}
        endsAt={secondsLeft === null ? null : Date.now() + secondsLeft * 1000}
        myUserId={ME}
        partnerName="Yuki"
      />
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage("en");
});

it("keeps the meaning to itself for the first 20 seconds", async () => {
  await show(60);
  expect(screen.getByText(/^Meaning in (19|20)s$/)).toBeTruthy();
  expect(screen.queryByText("umbrella")).toBeNull();
});

it("then shows the meaning", async () => {
  await show(39);
  expect(screen.getByText("umbrella")).toBeTruthy();
});

it("names what was in a photo without the right thing", async () => {
  jest.mocked(sendHuntPhoto).mockResolvedValue({
    found: false,
    seenIds: ["cup", "book", "chair", "table"],
    game: toGame(),
  });
  await show(60);

  await fireEvent.press(await screen.findByTestId("hunt-shutter"));

  expect(await screen.findByText(/· cup$/)).toBeTruthy();
  expect(screen.getByText(/· chair$/)).toBeTruthy();
  expect(screen.queryByText(/· table$/)).toBeNull();
  expect(sendHuntPhoto).toHaveBeenCalledWith("room", 2, "file:///a");
});

it("says who was first", async () => {
  await show(null, toGame({ phase: "reveal", foundById: 2 }));

  expect(screen.getByText("Yuki found it!")).toBeTruthy();
  expect(screen.getByText("umbrella")).toBeTruthy();
  await fireEvent.press(screen.getByTestId("hunt-skip"));
  expect(skipInGame).not.toHaveBeenCalled();
});
