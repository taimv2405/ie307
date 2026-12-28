import type { ClimbWish } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";

import { hangWish } from "@/lib/climb/climb-api";
import i18n from "@/lib/i18n";

import { toSigns } from "./vertical-text";
import { WishComposer } from "./wish-composer";

jest.mock("@/lib/climb/climb-api", () => ({ hangWish: jest.fn() }));
jest.mock("@/lib/auth", () => ({
  ...jest.requireActual("@/lib/auth"),
  useAuthUser: () => ({ jlptLevel: "N4" }),
}));
// Jest cannot load the icons, they only come as ES modules.
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
const hang = jest.mocked(hangWish);

let client: QueryClient;
const onClose = jest.fn();

async function open(current: ClimbWish | null = null) {
  client = new QueryClient();
  await render(
    <QueryClientProvider client={client}>
      <WishComposer current={current} onClose={onClose} />
    </QueryClientProvider>,
  );
}

const write = (text: string) =>
  fireEvent.changeText(screen.getByTestId("wish-input"), text);
const press = (id: string) => fireEvent.press(screen.getByTestId(id));

beforeEach(async () => {
  hang.mockReset();
  onClose.mockReset();
  await i18n.changeLanguage("en");
});
afterEach(() => client.clear());

it("only hangs up wishes in Japanese", async () => {
  hang.mockResolvedValue({ mine: null, wishes: [] });
  await open();

  await write("I want to go to Japan");
  await press("wish-hang");
  expect(hang).not.toHaveBeenCalled();

  await write(" 日本へ行きたい ");
  await press("wish-color-blue");
  await press("wish-hang");
  await waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(hang.mock.calls[0][0]).toEqual({
    text: "日本へ行きたい",
    color: "blue",
  });
});

it("offers a line about the learner's own exam", async () => {
  await open();
  await press("wish-idea-0");
  expect(screen.getByTestId("wish-input").props.value).toBe(
    "N4に合格できますように",
  );
});

it("stays open and says so when it could not be hung up", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  hang.mockRejectedValue(new Error("offline"));
  await open();
  await press("wish-idea-1");
  await press("wish-hang");

  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(onClose).not.toHaveBeenCalled();
});

it("keeps short numbers together when the text stands upright", () => {
  expect(toSigns("N2に12月")).toEqual(["N2", "に", "12", "月"]);
  expect(toSigns("100点")).toEqual(["1", "0", "0", "点"]);
});
