import {
  type JlptLevel,
  type MatchCondition,
  type MatchFilters,
  NO_MATCH_FILTERS,
} from "@ie307/contracts";
import { render, screen } from "@testing-library/react-native";

import i18n from "@/lib/i18n";

import { MatchOfferCard } from "./match-offer-card";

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

async function show(
  level: JlptLevel,
  missed: MatchCondition[],
  filters: Partial<MatchFilters>,
) {
  await render(
    <MatchOfferCard
      filters={{ ...NO_MATCH_FILTERS, ...filters }}
      offer={{
        missed,
        confirmed: false,
        partner: {
          id: 7,
          name: "Haruka",
          avatarUrl: null,
          look: null,
          level,
          isOnline: true,
          city: "kyoto",
          isAi: false,
        },
      }}
    />,
  );
}

beforeEach(() => i18n.changeLanguage("en"));

it.each([
  ["N5", ["N4", "N3"], "Level N5, lower than you chose (N4, N3)"],
  ["N1", ["N4", "N3"], "Level N1, higher than you chose (N4, N3)"],
  ["N3", ["N5", "N1"], "Level N3, not one you chose (N5, N1)"],
] as const)(
  "warns about %s when %s was asked for",
  async (level, levels, text) => {
    await show(level, ["levels"], { levels: [...levels] });
    expect(screen.getByText(text)).toBeTruthy();
  },
);

it("names every condition that is not met, and only those", async () => {
  await show("N4", ["place", "goal", "interests"], {
    place: "japan",
    goal: "exam",
    interests: ["music"],
  });
  expect(screen.getByText("Not where you chose (In Japan)")).toBeTruthy();
  expect(screen.getByText("Not here for Exam prep")).toBeTruthy();
  expect(screen.getByTestId("match-offer-missed-interests")).toBeTruthy();
  expect(screen.queryByTestId("match-offer-missed-levels")).toBeNull();
});
