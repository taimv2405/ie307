import type { ClimbResponse } from "@ie307/contracts";
import { fireEvent, render, screen } from "@testing-library/react-native";

import i18n from "@/lib/i18n";

import { FloorPicker } from "./floor-picker";

const mockGo = jest.fn();
jest.mock("@/lib/climb/use-climb", () => ({
  useGoToFloor: () => ({ mutate: mockGo, isPending: false }),
}));
jest.mock("@/lib/name-card/use-card-fonts", () => ({
  useCardFonts: () => false,
}));
jest.mock("@/components/toast", () => ({
  showErrorToast: jest.fn(),
  showInfoToast: jest.fn(),
}));
jest.mock("../floor/reward-list", () => ({
  useRewardName: () => () => "a gift",
}));
// Jest cannot load the icons, they only come as ES modules.
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);

const CLIMB: ClimbResponse = {
  floor: "reef",
  points: 24,
  total: 144,
  floors: [
    { floor: "fuji", points: 120, isCleared: true },
    { floor: "reef", points: 24, isCleared: false },
  ],
  lanterns: { duel: 0, study: 0, bond: 0 },
  week: { points: 40, rank: 1, endsAt: "2026-12-28T00:00:00.000Z" },
  climbers: [],
  bridge: null,
};

const press = (id: string) => fireEvent.press(screen.getByTestId(id));

it("goes back up, and only tells how to open the floors further down", async () => {
  await i18n.changeLanguage("en");
  const onClose = jest.fn();
  mockGo.mockImplementation((_, { onSuccess }) => onSuccess());
  await render(<FloorPicker climb={CLIMB} onClose={onClose} />);

  await press("pick-reef");
  await press("pick-palace");
  await press("pick-secret");
  expect(mockGo).not.toHaveBeenCalled();
  expect(screen.getByText("The gate at Coral Sea leads here")).toBeTruthy();
  // What is down there stays a secret.
  expect(screen.queryByTestId("pick-ship")).toBeNull();

  await press("pick-fuji");
  expect(mockGo).toHaveBeenCalledWith("fuji", expect.anything());
  expect(onClose).toHaveBeenCalledTimes(1);
});
