import type { CreatedActivity } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import { showErrorToast } from "@/components/toast";
import { ApiError } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import i18n from "@/lib/i18n";
import { EMPTY_TODAY } from "@/lib/today/apply-action";
import { postActivity } from "@/lib/today/today-api";
import {
  getAccountKey,
  selectAccount,
  selectPhrases,
  usePhraseStore,
  useTodayStore,
} from "@/lib/today/today-store";

import { TodayCard } from "./today-card";

jest.mock("@/lib/today/today-api", () => ({ postActivity: jest.fn() }));
jest.mock("@/components/toast", () => ({ showErrorToast: jest.fn() }));
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
// Jest cannot load the icons, they only come as ES modules.
jest.mock("lucide-react-native", () => ({
  ArrowRight: () => null,
  Check: () => null,
  ChevronRight: () => null,
  Plus: () => null,
}));
const post = jest.mocked(postActivity);

const KEY = getAccountKey("1", "en");
const ID = "custom-0b9f8f5e-5d1c-4a53-9a55-0d3c1c1f7a10";
const HAIRCUT: CreatedActivity = {
  activity: { id: ID, title: "Cắt tóc", emoji: "💇" },
  phrases: [1, 2, 3, 4, 5].map((number) => ({
    id: `${ID}:${number}`,
    activityId: ID,
    text: `phrase ${number}`,
    pronunciation: null,
    meaning: "nghĩa",
    usage: "cách dùng",
    grammarPattern: "mẫu câu",
    example: { text: "x", translation: "x", spans: [{ start: 0, end: 1 }] },
  })),
};

const getAccount = () => selectAccount(KEY)(useTodayStore.getState());

async function renderCard() {
  const client = new QueryClient({
    defaultOptions: { mutations: { gcTime: 0 } },
  });
  await render(
    <QueryClientProvider client={client}>
      <TodayCard />
    </QueryClientProvider>,
  );
}

async function submit(text: string) {
  await renderCard();
  await fireEvent.changeText(screen.getByTestId("today-input"), text);
  await fireEvent.press(screen.getByTestId("today-submit"));
}

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.setState({
    user: {
      id: "1",
      email: "a@example.com",
      name: "A",
      role: "learner",
      provider: "email",
      avatarUrl: null,
    },
  });
  useTodayStore.setState({
    accounts: { [KEY]: { state: EMPTY_TODAY, pending: [] } },
  });
  usePhraseStore.setState({ accounts: {} });
});

it("plans the phrases written for a new activity and opens them", async () => {
  post.mockResolvedValue(HAIRCUT);
  await submit("  đi cắt tóc ");

  expect(await screen.findByText("Cắt tóc")).toBeTruthy();
  expect(post).toHaveBeenCalledWith({
    language: "en",
    level: "A2",
    text: "đi cắt tóc",
  });
  expect(selectPhrases(KEY)(usePhraseStore.getState())).toHaveLength(5);
  expect(getAccount().pending).toMatchObject([
    {
      type: "addPlan",
      activityId: ID,
      phraseIds: [1, 2, 3, 4].map((number) => `${ID}:${number}`),
    },
  ]);
  expect(router.push).toHaveBeenCalledWith({
    pathname: "/pack/[activity]",
    params: { activity: ID },
  });
});

it("uses the ready-made pack without asking the server", async () => {
  usePhraseStore.setState({
    accounts: { [KEY]: [{ ...HAIRCUT.phrases[0], activityId: "drinks" }] },
  });
  await submit("tối nay đi nhậu");
  expect(post).not.toHaveBeenCalled();
  expect(getAccount().pending).toMatchObject([
    { type: "addPlan", activityId: "drinks" },
  ]);
});

it.each([
  [422, "today.create.notActivity"],
  [429, "today.create.tooMany"],
  [503, "today.create.failed"],
])("explains a %i and keeps the text", async (status, key) => {
  post.mockRejectedValue(new ApiError(status, "failed"));
  await submit("đi cắt tóc");

  const message = await screen.findByTestId("today-create-error");
  expect(message).toHaveTextContent(i18n.t(key as "today.create.failed"));
  expect(screen.getByTestId("today-input").props.value).toBe("đi cắt tóc");
  expect(getAccount().pending).toEqual([]);
});

it("does not plan an activity whose phrases are not on the device yet", async () => {
  useTodayStore.setState({
    accounts: {
      [KEY]: {
        state: { ...EMPTY_TODAY, activities: [HAIRCUT.activity] },
        pending: [],
      },
    },
  });
  await renderCard();
  await fireEvent.press(screen.getByTestId(`activity-${ID}`));

  expect(getAccount().pending).toEqual([]);
  expect(router.push).not.toHaveBeenCalled();
  expect(showErrorToast).toHaveBeenCalledWith(
    i18n.t("sync.error.title"),
    i18n.t("sync.error.body"),
  );
});
