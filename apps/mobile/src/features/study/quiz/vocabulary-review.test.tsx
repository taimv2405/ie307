import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { authorizedRequest } from "@/lib/auth/authorized-request";
import { useFocusStore } from "@/lib/focus/focus-store";
import i18n from "@/lib/i18n";

import { STUDY_BY_LEVEL } from "../data";
import { VocabularyReview } from "./vocabulary-review";

const mockSpeak = jest.fn();
jest.mock("@/hooks/use-pronunciation", () => ({
  usePronunciation: () => mockSpeak,
}));
jest.mock("@/lib/auth/authorized-request", () => ({
  authorizedRequest: jest.fn(),
}));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);

const word = STUDY_BY_LEVEL.N4.vocab[0]!;
const client = new QueryClient();

beforeEach(async () => {
  jest.clearAllMocks();
  client.clear();
  await i18n.changeLanguage("vi");
  useFocusStore.setState({ active: null, journal: [] });
  const { actions } = useFocusStore.getState();
  actions.start({ level: "N4" });
  actions.recordWordAnswer("N4", word.id, false);
  actions.recordWordAnswer("N4", word.id, false);
  actions.finish();
});

async function openReview(source = "active") {
  await render(
    <QueryClientProvider client={client}>
      <VocabularyReview source={source} onClose={jest.fn()} />
    </QueryClientProvider>,
  );
}

it("keeps the example and retry available offline, then displays readings when the request succeeds", async () => {
  jest
    .mocked(authorizedRequest)
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce({
      tokens: [
        {
          start: 0,
          words: [],
          pieces: [{ text: "旅行", reading: "りょこう" }],
        },
      ],
    });
  await openReview();
  expect(screen.getByText(word.exampleVi)).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(word.exampleJp));
  expect(mockSpeak).toHaveBeenCalledWith(word.exampleJp);
  expect(authorizedRequest).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId(`review-reading-${word.id}`));
  expect(await screen.findByText(/Chưa tải được cách đọc/)).toBeOnTheScreen();
  expect(authorizedRequest).toHaveBeenCalledWith(
    "/dictionary/read",
    expect.anything(),
    expect.objectContaining({ body: JSON.stringify({ text: word.exampleJp }) }),
  );
  expect(screen.getByTestId(`review-retry-${word.id}`)).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(i18n.t("readings.lookup.retry")));
  expect(await screen.findByText("りょこう")).toBeOnTheScreen();
});

it("tracks a corrected word separately from the score and keeps it in the saved session", async () => {
  await openReview();
  expect(screen.getByText("Đã sửa 0/1 từ")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId(`review-retry-${word.id}`));
  expect(screen.queryByText(word.exampleJp)).toBeNull();
  await fireEvent.press(screen.getByText(word.meaningVi));
  expect(screen.getByText("Đã sửa 1/1 từ")).toBeOnTheScreen();
  await screen.unmount();
  const { actions } = useFocusStore.getState();
  actions.save(false);
  const entry = useFocusStore.getState().journal[0]!;
  expect(entry.completed).toBe(false);
  expect(entry.goal).toMatchObject({
    correctIds: [],
    missedIds: [word.id],
    reviewedIds: [word.id],
  });
  await openReview(String(entry.finishedAt));
  expect(screen.getByText("Đã sửa 1/1 từ")).toBeOnTheScreen();
});
