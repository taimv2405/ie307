import type {
  DictionaryWord,
  Reading,
  TextToken,
  WordLookup,
} from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";

import { findCharacter } from "@/components/word-lookup/find-character";
import { ApiError } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";
import i18n from "@/lib/i18n";

import { fetchWords, postLookup, postPhrase } from "./lookup-api";
import { ReadingScreen } from "./reading-screen";
import { forgetOtherWords, saveWords } from "./saved-words";

jest.mock("./lookup-api", () => ({
  fetchWords: jest.fn(),
  postLookup: jest.fn(),
  postPhrase: jest.fn(),
}));
jest.mock("@/components/word-lookup/find-character", () => ({
  findCharacter: jest.fn(),
}));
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

const TEXT = "はしで食べる。";
const TRANSLATION = "Ăn bằng đũa.";
const READING: Reading = {
  id: 1,
  title: null,
  createdAt: "2026-12-12T10:40:00.000Z",
  sentences: [
    { id: 6, sortOrder: 0, text: "OK, go." },
    { id: 7, sortOrder: 1, text: TEXT },
  ],
};
const SECOND = READING.sentences[0].text.length + 1;

function word(headword: string, vietnamese: string): DictionaryWord {
  return {
    phraseId: `word-${headword}`,
    headword,
    reading: null,
    kinds: [],
    level: null,
    vietnamese,
    english: [`english ${headword}`],
    forms: [],
  };
}

function token(start: number, text: string, words: DictionaryWord[]) {
  return { start, pieces: [{ text, reading: null }], words };
}

const TOKENS: TextToken[] = [
  token(0, "はし", [word("橋", "cây cầu"), word("箸", "đũa")]),
  token(2, "で", [word("で", "ở, tại")]),
  token(3, "食べる", [word("食べる", "ăn")]),
  token(6, "。", []),
];

const lookups = new Map<
  number,
  { resolve: (lookup: WordLookup) => void; reject: (error: Error) => void }
>();

async function settle(change: () => void = () => {}) {
  await act(async () => {
    change();
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

async function tap(at: number) {
  jest.mocked(findCharacter).mockResolvedValue(at);
  await fireEvent.press(screen.getAllByText(/はしで食べる/)[0], {
    nativeEvent: { pageX: 0, pageY: 0 },
  });
  await settle();
}

const getPanel = () => within(screen.getByTestId("lookup-panel"));

beforeEach(async () => {
  await i18n.changeLanguage("vi");
  lookups.clear();
  jest.mocked(fetchWords).mockReset().mockResolvedValue({ tokens: TOKENS });
  jest
    .mocked(postLookup)
    .mockReset()
    .mockImplementation(
      (_, { start }) =>
        new Promise((resolve, reject) =>
          lookups.set(start, { resolve, reject }),
        ),
    );
  jest
    .mocked(postPhrase)
    .mockReset()
    .mockReturnValue(new Promise(() => {}));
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
  forgetOtherWords("1", []);
  const client = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity, staleTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  client.setQueryData(["readings", "1", 1], READING);
  await render(
    <QueryClientProvider client={client}>
      <ReadingScreen />
    </QueryClientProvider>,
  );
});

afterEach(() =>
  settle(() => {
    for (const { reject } of lookups.values()) reject(new Error("stopped"));
  }),
);

it("looks up the Japanese word that was tapped, not the whole sentence", async () => {
  await tap(SECOND + 4);
  expect(fetchWords).toHaveBeenCalledWith(7, expect.anything());
  expect(postLookup).toHaveBeenCalledWith(
    7,
    { start: 3, meaningIn: "vi" },
    expect.anything(),
  );
  expect(screen.getAllByText("食べる")).toHaveLength(3);
  expect(getPanel().getByText("ăn")).toBeTruthy();
});

it("leaves text in other languages alone", async () => {
  await tap(1);
  expect(screen.queryByTestId("lookup-panel")).toBeNull();
  expect(fetchWords).not.toHaveBeenCalled();
});

it("switches to the word that fits the sentence, and saves that one", async () => {
  await tap(SECOND);
  expect(getPanel().getByText("cây cầu")).toBeTruthy();

  await settle(() =>
    lookups.get(0)?.resolve({
      phraseId: "word-箸",
      meaning: "đôi đũa",
      translation: TRANSLATION,
    }),
  );
  expect(getPanel().getByText("đôi đũa")).toBeTruthy();
  expect(getPanel().queryByText("english 箸")).toBeNull();
  expect(getPanel().getByText(TRANSLATION)).toBeTruthy();

  await fireEvent.press(getPanel().getByTestId("lookup-save"));
  await settle();
  expect(postPhrase).toHaveBeenCalledWith(7, {
    start: 0,
    phraseId: "word-箸",
    meaningIn: "vi",
  });
});

it("ignores the answer for a word that is no longer selected", async () => {
  await tap(SECOND);
  await tap(SECOND + 4);
  await settle(() =>
    lookups.get(0)?.resolve({
      phraseId: "word-箸",
      meaning: "đôi đũa",
      translation: TRANSLATION,
    }),
  );
  expect(getPanel().getByText("ăn")).toBeTruthy();
  expect(getPanel().queryByText("đôi đũa")).toBeNull();
});

it("still shows and saves the word when the AI is busy", async () => {
  await tap(SECOND + 4);
  await settle(() => lookups.get(3)?.reject(new ApiError(503, "busy")));
  expect(
    getPanel().getByText(i18n.t("readings.lookup.errors.busy")),
  ).toBeTruthy();
  expect(getPanel().getByText("ăn")).toBeTruthy();

  await fireEvent.press(getPanel().getByTestId("lookup-save"));
  await settle();
  expect(postPhrase).toHaveBeenCalledWith(
    7,
    expect.objectContaining({ phraseId: "word-食べる" }),
  );
});

it("shows the saved dictionary words offline", async () => {
  saveWords("1", 7, { tokens: TOKENS });
  jest.mocked(fetchWords).mockRejectedValue(new TypeError("offline"));
  jest.mocked(postLookup).mockRejectedValue(new TypeError("offline"));

  await tap(SECOND + 4);
  expect(getPanel().getByText("ăn")).toBeTruthy();
  expect(
    getPanel().getByText(i18n.t("readings.lookup.errors.offline")),
  ).toBeTruthy();
});
