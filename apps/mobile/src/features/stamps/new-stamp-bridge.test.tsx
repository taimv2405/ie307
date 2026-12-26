import type { CityId, SocialWsEvent } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import i18n from "@/lib/i18n";

import { NewStampBridge } from "./new-stamp-bridge";

// The real one needs its native side.
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  cubicBezier: () => "ease",
  useReducedMotion: () => true,
}));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("@/components/stamps/city-stamp", () => ({
  CityStamp: () => null,
  toStampDate: () => "2026.12.26",
}));
jest.mock("@/lib/name-card/use-card-fonts", () => ({
  useCardFonts: () => true,
}));
jest.mock("@/lib/auth", () => ({
  useAuthUser: () => ({ id: "1" }),
  useCanEnterApp: () => true,
}));
jest.mock("@/lib/social/social-api", () => ({ fetchStampBook: jest.fn() }));
const mockListeners = new Set<(event: SocialWsEvent) => void>();
jest.mock("@/lib/social/social-ws", () => ({
  subscribeSocialEvents: (listener: (event: SocialWsEvent) => void) => {
    mockListeners.add(listener);
    return () => mockListeners.delete(listener);
  },
}));

function receiveStamp(city: CityId, name: string) {
  return act(async () => {
    for (const listener of mockListeners) {
      listener({
        type: "stamp",
        stamp: {
          city,
          stampedAt: "2026-12-26T09:00:00.000Z",
          partner: { id: 2, name },
        },
      });
    }
    await Promise.resolve();
  });
}

const pass = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
    await Promise.resolve();
  });

beforeEach(async () => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  await i18n.changeLanguage("en");
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <NewStampBridge />
    </QueryClientProvider>,
  );
});

afterEach(() => {
  jest.useRealTimers();
});

describe("NewStampBridge", () => {
  it("shows a new stamp and who it came from, then leaves", async () => {
    expect(screen.queryByTestId("new-stamp")).toBeNull();
    await receiveStamp("osaka", "Ken");
    expect(screen.getByText("Osaka, Japan")).toBeOnTheScreen();
    expect(screen.getByText("From your chat with Ken")).toBeOnTheScreen();
    await pass(5_000);
    expect(screen.queryByTestId("new-stamp")).toBeNull();
  });

  it("shows two stamps one after the other", async () => {
    await receiveStamp("osaka", "Ken");
    await receiveStamp("paris", "Lan");
    expect(screen.queryByText("Paris, France")).toBeNull();
    await pass(5_000);
    expect(screen.getByText("Paris, France")).toBeOnTheScreen();
  });

  it("opens the stamp book", async () => {
    await receiveStamp("osaka", "Ken");
    await fireEvent.press(screen.getByTestId("new-stamp"));
    expect(router.push).toHaveBeenCalledWith("/stamps");
    expect(screen.queryByTestId("new-stamp")).toBeNull();
  });
});
