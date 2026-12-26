import type { ChatPartner, FriendsResponse } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";

import i18n from "@/lib/i18n";
import {
  addFriend,
  fetchFriends,
  openFriendChat,
  removeFriend,
} from "@/lib/social/social-api";

import { FriendActions } from "./friend-actions";

jest.mock("@/lib/social/social-api", () => ({
  addFriend: jest.fn(),
  fetchFriends: jest.fn(),
  openFriendChat: jest.fn(),
  removeFriend: jest.fn(),
}));
// Jest cannot load the icons, they only come as ES modules.
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);

const aoi: ChatPartner = {
  id: 7,
  name: "Aoi",
  avatarUrl: null,
  look: null,
  level: "N3",
  isOnline: true,
  city: null,
  isAi: false,
};
const NOBODY: FriendsResponse = { friends: [], requests: [], sentIds: [] };
const onOpenChat = jest.fn();
let client: QueryClient;

async function open(lists: Partial<FriendsResponse>, isInChat = false) {
  client = new QueryClient();
  client.setQueryData(["socialFriends"], { ...NOBODY, ...lists });
  await render(
    <QueryClientProvider client={client}>
      <FriendActions
        userId={aoi.id}
        name={aoi.name}
        onOpenChat={isInChat ? undefined : onOpenChat}
      />
    </QueryClientProvider>,
  );
}

const press = (id: string) => fireEvent.press(screen.getByTestId(id));

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage("en");
});

afterEach(async () => {
  await act(() => client.clear());
});

it("asks someone, and lets the learner take it back", async () => {
  await open({});
  jest.mocked(addFriend).mockResolvedValue({ friendship: "sent" });
  jest.mocked(fetchFriends).mockResolvedValue({ ...NOBODY, sentIds: [aoi.id] });
  await press("friend-add");
  expect(await screen.findByText("Request sent")).toBeTruthy();
  expect(addFriend).toHaveBeenCalledWith(aoi.id);

  jest.mocked(removeFriend).mockResolvedValue({ friendship: "none" });
  jest.mocked(fetchFriends).mockResolvedValue(NOBODY);
  await press("friend-cancel");
  expect(await screen.findByTestId("friend-add")).toBeTruthy();
  expect(removeFriend).toHaveBeenCalledWith(aoi.id);
});

it("answers a request", async () => {
  await open({ requests: [aoi] });
  expect(screen.getByText("Aoi wants to be your friend")).toBeTruthy();
  jest.mocked(addFriend).mockResolvedValue({ friendship: "friends" });
  jest.mocked(fetchFriends).mockResolvedValue({ ...NOBODY, friends: [aoi] });
  await press("friend-accept");
  expect(await screen.findByTestId("friend-chat")).toBeTruthy();
});

it("writes to a friend, and only unfriends after asking", async () => {
  await open({ friends: [aoi] });
  jest
    .mocked(openFriendChat)
    .mockResolvedValue({ id: "room" } as Awaited<
      ReturnType<typeof openFriendChat>
    >);
  await press("friend-chat");
  await waitFor(() => expect(onOpenChat).toHaveBeenCalledWith("room"));

  await press("friend-is-friend");
  expect(screen.getByText("Unfriend Aoi?")).toBeTruthy();
  await press("friend-keep");
  expect(removeFriend).not.toHaveBeenCalled();

  await press("friend-is-friend");
  jest.mocked(removeFriend).mockResolvedValue({ friendship: "none" });
  jest.mocked(fetchFriends).mockResolvedValue(NOBODY);
  await press("friend-remove");
  expect(await screen.findByTestId("friend-add")).toBeTruthy();
});

it("says when it did not work", async () => {
  await open({});
  jest.mocked(addFriend).mockRejectedValue(new Error("offline"));
  await press("friend-add");
  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(screen.getByTestId("friend-add")).toBeTruthy();
});

it("shows nothing about a friend inside their chat", async () => {
  await open({ friends: [aoi] }, true);
  expect(screen.queryByTestId("friend-chat")).toBeNull();
});
