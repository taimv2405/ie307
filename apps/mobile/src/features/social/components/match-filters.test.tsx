import { type MatchFilters, NO_MATCH_FILTERS } from "@ie307/contracts";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Pressable as MockPressable } from "react-native";

import { type AuthUser, useAuthStore } from "@/lib/auth";
import i18n from "@/lib/i18n";
import {
  useMatchFilters,
  useMatchFiltersStore,
} from "@/lib/social/match-filters";

import { formatLevels } from "../use-filter-labels";
import { MatchFilterSheet } from "./match-filter-sheet";
import { MatchSuggestions } from "./match-suggestions";

let mockCityToSave: AuthUser["city"] = null;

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
jest.mock("@/components/city-sheet", () => ({
  CitySheet: ({
    visible,
    onClose,
  }: {
    visible: boolean;
    onClose: () => void;
  }) =>
    visible && (
      <MockPressable
        testID="city-sheet"
        onPress={() => {
          if (mockCityToSave) mockLiveIn(mockCityToSave);
          onClose();
        }}
      />
    ),
}));

function mockLiveIn(city: AuthUser["city"]) {
  useAuthStore.setState({
    user: {
      id: "1",
      email: "learner@example.com",
      name: "Minh",
      role: "learner",
      provider: "email",
      avatarUrl: null,
      bio: null,
      jlptLevel: "N5",
      city,
      look: null,
      interests: [],
      hideCity: false,
      hideOnline: false,
      hasPassword: true,
      needsSetup: false,
    },
  });
}

function Sheet() {
  const filters = useMatchFilters();
  return (
    <MatchFilterSheet
      openAt="levels"
      filters={filters}
      countries={["JP", "TW"]}
      fitCount={3}
      onClose={jest.fn()}
    />
  );
}

const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const getSaved = () => {
  const { actions: _actions, ...filters } = useMatchFiltersStore.getState();
  return filters;
};

beforeEach(async () => {
  useMatchFiltersStore.setState(NO_MATCH_FILTERS);
  mockCityToSave = null;
  mockLiveIn(null);
  await i18n.changeLanguage("en");
});

describe("MatchFilterSheet", () => {
  it("combines conditions and clears them all at once", async () => {
    await render(<Sheet />);
    await press("match-level-N3");
    await press("match-level-N5");
    await press("match-place-japan");
    await press("match-goal-exam");
    await press("interest-anime");
    expect(getSaved()).toEqual({
      levels: ["N5", "N3"],
      place: "japan",
      goal: "exam",
      interests: ["anime"],
    });

    await press("match-level-N5");
    expect(getSaved().levels).toEqual(["N3"]);

    await press("match-filter-reset");
    expect(getSaved()).toEqual(NO_MATCH_FILTERS);
    expect(screen.queryByTestId("match-filter-reset")).toBeNull();
  });

  it("asks where the learner is before looking nearby", async () => {
    mockCityToSave = "osaka";
    await render(<Sheet />);
    await press("match-place-city");
    expect(getSaved().place).toBe("anywhere");

    await press("city-sheet");
    expect(getSaved().place).toBe("city");
  });

  it("does not look nearby when no city was chosen", async () => {
    await render(<Sheet />);
    await press("match-place-country");
    await press("city-sheet");
    expect(getSaved().place).toBe("anywhere");
  });

  it("looks everywhere again once the learner's city is gone", async () => {
    useMatchFiltersStore.setState({ place: "city" });
    await render(<Sheet />);
    expect(
      screen.getByRole("radio", { name: "Anywhere", checked: true }),
    ).toBeTruthy();
  });
});

describe("MatchSuggestions", () => {
  const filters: MatchFilters = {
    levels: ["N1"],
    place: "japan",
    goal: "exam",
    interests: [],
  };

  it("drops only the condition that was tapped, best ones first", async () => {
    const onApply = jest.fn();
    await render(
      <MatchSuggestions
        filters={filters}
        fitCountWithout={{ levels: 1, place: 0, goal: 4 }}
        disabled={false}
        onApply={onApply}
      />,
    );
    expect(
      screen.getAllByRole("button").map(({ props }) => props.testID),
    ).toEqual(["match-drop-goal", "match-drop-levels"]);

    await press("match-drop-levels");
    expect(onApply).toHaveBeenCalledWith({ ...filters, levels: [] });
  });

  it("offers to clear everything when no single condition is to blame", async () => {
    const onApply = jest.fn();
    await render(
      <MatchSuggestions
        filters={filters}
        fitCountWithout={{ levels: 0, place: 0, goal: 0 }}
        disabled={false}
        onApply={onApply}
      />,
    );
    await press("match-drop-all");
    expect(onApply).toHaveBeenCalledWith(NO_MATCH_FILTERS);
  });
});

it.each([
  [["N4"], "N4"],
  [["N5", "N4"], "N5, N4"],
  [["N5", "N4", "N3"], "N5–N3"],
  [["N5", "N3", "N2"], "N5, N3, N2"],
] as const)("shows the levels %j as %s", (levels, expected) => {
  expect(formatLevels(levels)).toBe(expected);
});
