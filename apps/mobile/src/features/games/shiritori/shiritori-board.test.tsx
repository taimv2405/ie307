import type { GameState, ShiritoriState } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { askForHint, sayWord, skipInGame } from "@/lib/games/games-api";
import i18n from "@/lib/i18n";

import { ShiritoriBoard } from "./shiritori-board";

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
jest.mock("@/lib/voice/voice-player", () => ({ stopVoice: jest.fn() }));

const ME = 1;

function toGame(changes: Partial<ShiritoriState> = {}): GameState {
  return {
    id: "game",
    roomId: "room",
    kind: "shiritori",
    revision: 1,
    status: "playing",
    invitedById: 2,
    players: [
      { id: ME, level: "N5", score: 0, lives: 3, hints: 1 },
      { id: 2, level: "N5", score: 1, lives: 3, hints: 3 },
    ],
    endsInMs: 45_000,
    turnMs: 45_000,
    winnerId: null,
    endReason: null,
    shiritori: {
      turnId: ME,
      nextKana: "ね",
      words: [
        { playerId: 2, word: "お金", reading: "おかね", meaning: "money" },
      ],
      lastMiss: null,
      ...changes,
    },
    hunt: null,
    stones: null,
    karuta: null,
    rally: null,
  };
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { gcTime: Infinity },
    mutations: { gcTime: Infinity },
  },
});

async function show(game: GameState) {
  await render(
    <QueryClientProvider client={queryClient}>
      <ShiritoriBoard
        game={game}
        state={game.shiritori!}
        myUserId={ME}
        partnerName="Yuki"
      />
    </QueryClientProvider>,
  );
}

async function write(text: string) {
  await fireEvent.changeText(screen.getByTestId("shiritori-input"), text);
  await fireEvent.press(screen.getByTestId("shiritori-send"));
}

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage("en");
});

it("sends a word written in latin letters as kana, but not half of one", async () => {
  jest
    .mocked(sayWord)
    .mockResolvedValue({ problem: null, word: "ねこ", game: toGame() });
  await show(toGame());

  await write("nek");
  expect(sayWord).not.toHaveBeenCalled();

  await write("neko");
  expect(sayWord).toHaveBeenCalledWith("room", ["ねこ"]);
});

it("says what is wrong with a word and still shows the hint", async () => {
  jest
    .mocked(sayWord)
    .mockResolvedValue({ problem: "wrongStart", word: "いぬ", game: toGame() });
  jest.mocked(askForHint).mockResolvedValue({
    pattern: "ね◯",
    meaning: "cat",
    game: toGame(),
  });
  await show(toGame());

  await write("inu");
  expect(await screen.findByText("“いぬ” does not start with ね")).toBeTruthy();
  await fireEvent.press(screen.getByTestId("shiritori-ask-hint"));
  expect(await screen.findByText("ね◯ · cat")).toBeTruthy();
  expect(screen.getByTestId("shiritori-problem")).toBeTruthy();
});

it("waits while the partner is thinking", async () => {
  await show(
    toGame({
      turnId: 2,
      lastMiss: { playerId: ME, reason: "passed", word: null },
    }),
  );

  expect(screen.getByText("Yuki is thinking…")).toBeTruthy();
  expect(screen.getByText("You: passed, −1 life")).toBeTruthy();
  await fireEvent.press(screen.getByTestId("shiritori-pass"));
  await write("neko");
  expect(skipInGame).not.toHaveBeenCalled();
  expect(sayWord).not.toHaveBeenCalled();
});
