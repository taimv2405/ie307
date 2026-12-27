import type { Reading, WordLookup } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";

import { useAuthStore } from "@/lib/auth";
import "@/lib/i18n";

import { postLookup } from "./lookup-api";
import { ReadingScreen } from "./reading-screen";

jest.mock("./lookup-api", () => ({ postLookup: jest.fn() }));
jest.mock("@/lib/today/today-api", () => ({
  fetchPhrases: () => new Promise(() => {}),
  postSync: () => new Promise(() => {}),
}));
jest.mock("expo-router", () => ({
  Stack: { Title: () => null },
  useLocalSearchParams: () => ({ id: "1" }),
}));
jest.mock("sonner-native", () => ({ toast: {}, Toaster: () => null }));
jest.mock("lucide-react-native", () => ({
  Check: () => null,
  Play: () => null,
  Square: () => null,
  Volume2: () => null,
  X: () => null,
}));
const post = jest.mocked(postLookup);

const READING: Reading = {
  id: 1,
  title: "The Night Market",
  createdAt: "2026-12-12T10:40:00.000Z",
  sentences: [{ id: 7, sortOrder: 0, text: "Linh opened it at random." }],
};

function lookup(headword: string, start: number): WordLookup {
  return {
    phraseId: `lookup-${headword}`,
    headword,
    pronunciation: null,
    meaning: `nghĩa của ${headword}`,
    translation: "Linh mở đại nó ra.",
    spans: [{ start, end: start + headword.length }],
  };
}

it("ignores the answer for a word that is no longer selected", async () => {
  useAuthStore.setState({
    user: {
      id: "1",
      email: "a@example.com",
      name: "A",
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
    },
  });
  const answers = new Map<number, (lookup: WordLookup) => void>();
  post.mockImplementation(
    (_, { wordIndex }) =>
      new Promise((resolve) => answers.set(wordIndex, resolve)),
  );
  async function answer(wordIndex: number, result: WordLookup) {
    await act(async () => {
      answers.get(wordIndex)?.(result);
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
  }
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, staleTime: Infinity } },
  });
  client.setQueryData(["readings", "1", 1], READING);
  await render(
    <QueryClientProvider client={client}>
      <ReadingScreen />
    </QueryClientProvider>,
  );

  await fireEvent.press(screen.getByText("opened"));
  await fireEvent.press(screen.getByText("random"));
  const panel = within(screen.getByTestId("lookup-panel"));

  await answer(4, lookup("random", 18));
  expect(await panel.findByText("nghĩa của random")).toBeTruthy();
  await answer(1, lookup("open", 5));
  expect(panel.getByText("nghĩa của random")).toBeTruthy();
  expect(panel.queryByText("nghĩa của open")).toBeNull();
});
