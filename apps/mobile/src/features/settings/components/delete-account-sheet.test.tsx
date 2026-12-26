import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { ApiError } from "@/lib/api";
import type { AuthUser } from "@/lib/auth";
import { deleteAccount } from "@/lib/auth/delete-account";
import i18n from "@/lib/i18n";

import { DeleteAccountSheet } from "./delete-account-sheet";
import { HOLD_MS } from "./hold-button";

jest.mock("@/lib/auth/delete-account", () => ({ deleteAccount: jest.fn() }));
jest.mock("@/lib/logger", () => ({ logger: { error: jest.fn() } }));
jest.mock("@/lib/theme/lucian-tokens", () => ({ WEB_NO_OUTLINE: {} }));
jest.mock("@/components/password-eye-button", () => ({
  PasswordEyeButton: () => null,
}));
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

const USER: AuthUser = {
  id: "1",
  email: "learner@example.com",
  name: "Minh",
  role: "learner",
  provider: "email",
  avatarUrl: null,
  bio: null,
  jlptLevel: "N5",
  city: null,
  look: null,
  interests: [],
  hideCity: false,
  hideOnline: false,
  hasPassword: true,
  needsSetup: false,
};
const remove = jest.mocked(deleteAccount);
let client: QueryClient;

async function open(changes?: Partial<AuthUser>) {
  client = new QueryClient();
  await render(
    <QueryClientProvider client={client}>
      <DeleteAccountSheet user={{ ...USER, ...changes }} onClose={jest.fn()} />
    </QueryClientProvider>,
  );
}

async function hold(ms: number) {
  await fireEvent(screen.getByTestId("delete-account-hold"), "pressIn");
  await act(() => jest.advanceTimersByTimeAsync(ms));
  await fireEvent(screen.getByTestId("delete-account-hold"), "pressOut");
  await act(() => jest.advanceTimersByTimeAsync(10));
}

const typePassword = (text: string) =>
  fireEvent.changeText(screen.getByTestId("delete-account-password"), text);

beforeEach(async () => {
  jest.useFakeTimers();
  remove.mockReset().mockResolvedValue(undefined);
  await i18n.changeLanguage("en");
});

afterEach(async () => {
  await act(() => client.clear());
  jest.useRealTimers();
});

it("does nothing when the button is let go too early", async () => {
  await open();
  await typePassword("secret-1");
  await hold(HOLD_MS - 200);
  await act(() => jest.advanceTimersByTimeAsync(HOLD_MS));
  expect(remove).not.toHaveBeenCalled();

  await hold(HOLD_MS + 50);
  expect(remove).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledWith("secret-1");
});

it("asks for the password first", async () => {
  await open();
  await hold(HOLD_MS + 50);
  expect(remove).not.toHaveBeenCalled();
  expect(screen.getByText("Please enter your password.")).toBeTruthy();
});

it("tells a wrong password from other problems", async () => {
  remove.mockRejectedValueOnce(new ApiError(403, "no"));
  await open();
  await typePassword("wrong");
  await hold(HOLD_MS + 50);
  expect(screen.getByText("That password is not right.")).toBeTruthy();

  await typePassword("other");
  expect(screen.queryByRole("alert")).toBeNull();
  remove.mockRejectedValueOnce(new Error("offline"));
  await hold(HOLD_MS + 50);
  expect(
    screen.getByText("Could not delete the account. Try again."),
  ).toBeTruthy();
});

it("does not ask someone without a password for one", async () => {
  await open({ provider: "google", hasPassword: false });
  expect(screen.queryByTestId("delete-account-password")).toBeNull();
  await hold(HOLD_MS + 50);
  expect(remove).toHaveBeenCalledWith(undefined);
});
