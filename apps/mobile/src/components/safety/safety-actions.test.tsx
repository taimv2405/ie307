import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";

import i18n from "@/lib/i18n";
import { blockLearner, reportLearner } from "@/lib/safety/safety-api";

import { SafetyActions } from "./safety-actions";

jest.mock("@/lib/safety/safety-api", () => ({
  blockLearner: jest.fn(),
  fetchBlockedLearners: jest.fn(),
  reportLearner: jest.fn(),
  unblockLearner: jest.fn(),
}));
jest.mock("@/lib/logger", () => ({ logger: { error: jest.fn() } }));
jest.mock("@/components/toast", () => ({ showInfoToast: jest.fn() }));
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

const ROOM_ID = "0b6f3c1e-7f0e-4c55-9a53-3d6f6f0a2c11";
const block = jest.mocked(blockLearner);
const report = jest.mocked(reportLearner);
const onBlocked = jest.fn();
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
let client: QueryClient;

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage("en");
  client = new QueryClient();
  await render(
    <QueryClientProvider client={client}>
      <SafetyActions
        userId={7}
        name="Aoi"
        roomId={ROOM_ID}
        onBlocked={onBlocked}
      />
    </QueryClientProvider>,
  );
});

afterEach(async () => {
  await act(() => client.clear());
});

it("blocks only after asking", async () => {
  block.mockResolvedValue({ blocked: [] });
  await press("profile-block");
  expect(screen.getByText("Block Aoi?")).toBeTruthy();
  expect(block).not.toHaveBeenCalled();

  await press("block-confirm");
  await waitFor(() => expect(onBlocked).toHaveBeenCalledTimes(1));
  expect(block.mock.calls[0]![0]).toBe(7);
  expect(screen.queryByText("Block Aoi?")).toBeNull();
});

it("says when blocking did not work, and stays open", async () => {
  block.mockRejectedValue(new Error("offline"));
  await press("profile-block");
  await press("block-confirm");
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(onBlocked).not.toHaveBeenCalled();
});

it("needs a reason, then reports and blocks them", async () => {
  report.mockResolvedValue({ ok: true });
  block.mockResolvedValue({ blocked: [] });
  await press("profile-report");
  await press("report-send");
  expect(report).not.toHaveBeenCalled();

  await press("reason-spam");
  await fireEvent.changeText(screen.getByTestId("report-note"), " links ");
  await press("report-send");
  await waitFor(() => expect(onBlocked).toHaveBeenCalledTimes(1));
  expect(report).toHaveBeenCalledWith(7, {
    reason: "spam",
    note: "links",
    roomId: ROOM_ID,
  });
});

it("can report without blocking", async () => {
  report.mockResolvedValue({ ok: true });
  await press("profile-report");
  await press("reason-other");
  await press("report-also-block");
  await press("report-send");
  expect(await screen.findByText("Thank you for telling us")).toBeTruthy();
  expect(block).not.toHaveBeenCalled();
  expect(report.mock.calls[0]![1].note).toBeUndefined();
});

it("does not report twice when only the block has to be tried again", async () => {
  report.mockResolvedValue({ ok: true });
  block.mockRejectedValueOnce(new Error("offline"));
  block.mockResolvedValueOnce({ blocked: [] });
  await press("profile-report");
  await press("reason-spam");
  await press("report-send");
  expect(await screen.findByRole("alert")).toBeTruthy();

  await press("report-send");
  await waitFor(() => expect(onBlocked).toHaveBeenCalledTimes(1));
  expect(report).toHaveBeenCalledTimes(1);
  expect(block).toHaveBeenCalledTimes(2);
});
