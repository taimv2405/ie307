import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { inviteToGame } from "@/lib/games/games-api";
import i18n from "@/lib/i18n";

import { GameSheet } from "./game-sheet";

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

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { gcTime: Infinity },
    mutations: { gcTime: Infinity },
  },
});

const show = () =>
  render(
    <QueryClientProvider client={queryClient}>
      <GameSheet
        roomId="room"
        partnerName="Yuki"
        record={undefined}
        onClose={jest.fn()}
      />
    </QueryClientProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(inviteToGame).mockReturnValue(new Promise(() => {}));
});

it("offers stone tablets to somebody who uses the app in Vietnamese", async () => {
  await i18n.changeLanguage("vi");
  await show();
  expect(screen.getByText(/KANJIDIC2/)).toBeTruthy();
  await fireEvent.press(screen.getByTestId("game-invite-stones"));
  expect(inviteToGame).toHaveBeenCalledWith("room", "stones");
});

it("leaves stone tablets out in English", async () => {
  await i18n.changeLanguage("en");
  await show();
  expect(screen.queryByTestId("game-invite-stones")).toBeNull();
  expect(screen.getByTestId("game-invite-hunt")).toBeTruthy();
});
