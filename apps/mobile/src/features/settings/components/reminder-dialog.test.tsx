import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";

import i18n from "@/lib/i18n";
import { useLearningPreferencesStore } from "@/lib/learning/preferences";
import {
  hasReminderPermission,
  requestReminderPermission,
  sendTestReminder,
} from "@/lib/reminders";

import { ReminderDialog } from "./reminder-dialog";

// Reanimated needs its native runtime, and its own mock loads that too.
jest.mock("react-native-reanimated", () => {
  const { View } =
    jest.requireActual<typeof import("react-native")>("react-native");
  return {
    __esModule: true,
    default: { View },
    cubicBezier: () => "ease",
    useReducedMotion: () => false,
  };
});
jest.mock("@/lib/reminders", () => ({
  minutesUntilReminder: () => 90,
  remindersSupported: true,
  hasReminderPermission: jest.fn(),
  requestReminderPermission: jest.fn(),
  sendTestReminder: jest.fn(),
}));
// Jest cannot load the icons, they only come as ES modules.
jest.mock("lucide-react-native", () => ({
  Bell: () => null,
  BellRing: () => null,
  Send: () => null,
  X: () => null,
}));
// The wheels scroll with Reanimated, which the mock above leaves out.
jest.mock("./reminder-time-picker", () => ({
  ReminderTimePicker: () => null,
}));

const request = jest.mocked(requestReminderPermission);
const sendTest = jest.mocked(sendTestReminder);

function isEnabled() {
  return useLearningPreferencesStore.getState().reminderEnabled;
}

beforeAll(async () => {
  await i18n.changeLanguage("en");
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(hasReminderPermission).mockResolvedValue(true);
  useLearningPreferencesStore.setState({ reminderEnabled: false });
});

describe("ReminderDialog", () => {
  it("stays off and says why when notifications are blocked", async () => {
    request.mockResolvedValue(false);
    await render(<ReminderDialog onClose={jest.fn()} />);

    await fireEvent.press(screen.getByTestId("reminder-switch"));

    expect(
      await screen.findByText(/Notifications are blocked/),
    ).toBeOnTheScreen();
    expect(isEnabled()).toBe(false);
    expect(screen.queryByTestId("reminder-test")).toBeNull();
  });

  it("turns on once allowed and offers a test", async () => {
    request.mockResolvedValue(true);
    sendTest.mockResolvedValue(true);
    await render(<ReminderDialog onClose={jest.fn()} />);

    await fireEvent.press(screen.getByTestId("reminder-switch"));
    await waitFor(() => expect(isEnabled()).toBe(true));

    await fireEvent.press(screen.getByTestId("reminder-test"));

    expect(
      await screen.findByText(/A test reminder arrives in 5 seconds/),
    ).toBeOnTheScreen();
    expect(sendTest).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Study reminders are on" }),
    );
  });

  it("turns off without asking", async () => {
    useLearningPreferencesStore.setState({ reminderEnabled: true });
    await render(<ReminderDialog onClose={jest.fn()} />);

    await fireEvent.press(screen.getByTestId("reminder-switch"));

    expect(isEnabled()).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });
});
