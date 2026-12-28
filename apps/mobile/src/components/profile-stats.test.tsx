import type { LearnerProfileResponse, ProfileLikes } from "@ie307/contracts";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";

import i18n from "@/lib/i18n";
import { likeProfile } from "@/lib/social/social-api";

import { ProfileStats } from "./profile-stats";

jest.mock("@/lib/social/social-api", () => ({ likeProfile: jest.fn() }));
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
// Fonts come from the native side too.
jest.mock("@/lib/name-card/use-card-fonts", () => ({
  useCardFonts: () => false,
}));
const like = jest.mocked(likeProfile);

const PROFILE: LearnerProfileResponse = {
  id: 7,
  name: "Aoi",
  avatarUrl: null,
  look: null,
  level: "N3",
  isOnline: true,
  city: null,
  isAi: false,
  bio: "",
  bioEn: null,
  interests: [],
  totalPoints: 120,
  rank: 4,
  streakDays: 0,
  examsPassed: 9,
  messagesCount: 0,
  likesCount: 2,
  likedByMe: false,
  stamps: { count: 0, shown: [] },
  climb: { floor: "clouds", points: 60 },
  joinedAt: "2026-12-01T00:00:00.000Z",
};

function Stats({ isMine }: { isMine: boolean }) {
  const { data } = useQuery<LearnerProfileResponse>({
    queryKey: ["socialProfile", PROFILE.id],
    queryFn: () => PROFILE,
    enabled: false,
  });
  return <ProfileStats userId={PROFILE.id} profile={data} isMine={isMine} />;
}

let client: QueryClient;

async function open({ isMine = false } = {}) {
  client = new QueryClient();
  client.setQueryData(["socialProfile", PROFILE.id], PROFILE);
  await render(
    <QueryClientProvider client={client}>
      <Stats isMine={isMine} />
    </QueryClientProvider>,
  );
}

const tap = () => fireEvent.press(screen.getByTestId("profile-like"));
const label = () => screen.getByTestId("profile-like").props.accessibilityLabel;

beforeEach(async () => {
  like.mockReset();
  await i18n.changeLanguage("en");
});
afterEach(() => client.clear());

it("shows the like before the server answers, then what the server says", async () => {
  let answer!: (likes: ProfileLikes) => void;
  like.mockReturnValue(new Promise((resolve) => (answer = resolve)));
  await open();
  await tap();

  await waitFor(() => expect(label()).toBe("Liked, Likes: 3"));
  expect(like.mock.calls).toEqual([[7, { liked: true }]]);

  // Someone else liked the profile in the meantime.
  await act(async () => answer({ likesCount: 4, likedByMe: true }));
  await waitFor(() => expect(label()).toBe("Liked, Likes: 4"));
});

it("takes the like back and says so when saving fails", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  like.mockRejectedValue(new Error("offline"));
  await open();
  await tap();

  expect(await screen.findByRole("alert")).toBeTruthy();
  expect(label()).toBe("Like, Likes: 2");
});

it("ends on the last of two quick taps", async () => {
  const answers: ((likes: ProfileLikes) => void)[] = [];
  like.mockImplementation(
    () => new Promise((resolve) => answers.push(resolve)),
  );
  await open();
  await tap();
  await waitFor(() => expect(label()).toBe("Liked, Likes: 3"));
  await tap();
  await waitFor(() => expect(label()).toBe("Like, Likes: 2"));

  await act(async () => answers[0]({ likesCount: 3, likedByMe: true }));
  await waitFor(() => expect(answers).toHaveLength(2));
  expect(label()).toBe("Like, Likes: 2");

  await act(async () => answers[1]({ likesCount: 2, likedByMe: false }));
  expect(like.mock.calls.map(([, body]) => body.liked)).toEqual([true, false]);
  expect(label()).toBe("Like, Likes: 2");
});

it("shows the likes on one's own profile without a button", async () => {
  await open({ isMine: true });
  expect(screen.getByText("Likes")).toBeTruthy();
  expect(screen.queryByTestId("profile-like")).toBeNull();
});

it("shows how far the learner has climbed", async () => {
  await open();
  expect(screen.getByTestId("profile-climb")).toHaveTextContent(
    /Sea of clouds.*2/i,
  );
});
