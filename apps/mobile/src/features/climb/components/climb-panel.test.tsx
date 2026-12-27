import type { ClimbResponse } from "@ie307/contracts";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import i18n from "@/lib/i18n";

import { ClimbPanel } from "./climb-panel";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), navigate: jest.fn() },
}));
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

const CLIMB: ClimbResponse = {
  floor: "fuji",
  points: 40,
  total: 40,
  floors: [{ floor: "fuji", points: 40, isCleared: false }],
  lanterns: { duel: 1, study: 0, bond: 0 },
  week: { points: 40, rank: 1, endsAt: "2026-12-28T00:00:00.000Z" },
  climbers: [],
  bridge: null,
};

const press = (id: string) => fireEvent.press(screen.getByTestId(id));

it("makes room for the map and comes back", async () => {
  await i18n.changeLanguage("en");
  await render(<ClimbPanel climb={CLIMB} onOpenFloor={jest.fn()} />);
  expect(screen.getByTestId("climb-next")).toBeTruthy();

  await press("climb-hide-panel");
  expect(screen.queryByTestId("climb-next")).toBeNull();
  // Where the learner is stays in sight.
  expect(screen.getByText("Mt. Fuji, station 3")).toBeTruthy();

  await press("climb-show-panel");
  expect(screen.getByTestId("climb-next")).toBeTruthy();
});

it("still leads to more points on a floor behind the learner", async () => {
  await i18n.changeLanguage("en");
  await render(
    <ClimbPanel
      climb={{
        ...CLIMB,
        points: 120,
        floors: (["fuji", "clouds", "reef"] as const).map((floor) => ({
          floor,
          points: 240,
          isCleared: true,
        })),
      }}
      onOpenFloor={jest.fn()}
    />,
  );
  await press("climb-next");
  expect(router.navigate).toHaveBeenCalledWith("/chats");
});
