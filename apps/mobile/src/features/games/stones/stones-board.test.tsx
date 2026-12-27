import type { GameState, StonesColumn, StonesState } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";

import {
  answerFinalWord,
  continueStones,
  endStonesTurn,
  openColumn,
  readHeard,
  turnStone,
} from "@/lib/games/stones-api";
import i18n from "@/lib/i18n";

import { StonesBoard } from "./stones-board";
import { StonesReview } from "./stones-review";

const mockPronounce = jest.fn();
const mockStart = jest.fn();
let mockHear: (candidates: string[]) => void = () => {};

jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  cubicBezier: () => "ease",
  useReducedMotion: () => true,
}));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("expo-image", () => ({ Image: () => null }));
jest.mock("@/components/toast", () => ({ showErrorToast: jest.fn() }));
jest.mock("@/lib/games/stones-api");
jest.mock("@/lib/voice/voice-player", () => ({ stopVoice: jest.fn() }));
jest.mock("@/hooks/use-pronunciation", () => ({
  usePronunciation: () => mockPronounce,
  hasVoice: () => Promise.resolve(true),
}));
jest.mock("../shiritori/use-japanese-speech", () => ({
  useJapaneseSpeech: (onHeard: (candidates: string[]) => void) => {
    mockHear = onHeard;
    return {
      isListening: false,
      transcript: "",
      start: mockStart,
      finish: jest.fn(),
      cancel: jest.fn(),
    };
  },
}));

const ME = 1;
const YUKI = 2;

const LOCKS: [string, string[], string[]][] = [
  ["損失", ["Tổn", "Thất"], ["そん", "しつ"]],
  ["電流", ["Điện", "Lưu"], ["でん", "りゅう"]],
  ["公園", ["Công", "Viên"], ["こう", "えん"]],
];
const TILES = ["そ", "ん", "し", "つ", "と", "た", "く", "う", "て", "り"];

function toColumn(index: number): StonesColumn {
  const [word, syllables] = LOCKS[index];
  return {
    word,
    syllables,
    slots:
      index === 1
        ? [
            ["゛", ""],
            ["", ""],
          ]
        : [
            ["", ""],
            ["", ""],
          ],
    tiles: TILES,
    stones: Array.from("三困神質太").map((kanji, at) => ({
      kanji: String.fromCodePoint(kanji.codePointAt(0)! + index),
      syllable: `S${at}`,
      reading: null,
    })),
    blockedIds: [],
    opened: null,
  };
}

const ANSWER = {
  readings: ["そん", "しつ"],
  vi: "tổn thất",
  en: "loss",
  falseFriend: "Ghi chú",
};

function open(column: StonesColumn, byId: number | null): StonesColumn {
  const law = (stone: number) => ({
    stone,
    part: "initial" as const,
    viet: "th",
    sound: "sh",
    hits: 101,
    total: 131,
  });
  return {
    ...column,
    stones: column.stones.map((stone) => ({ ...stone, reading: "さん" })),
    opened: {
      ...ANSWER,
      byId,
      points: 4,
      laws: [0, 1, 2, 3].map(law),
      falseLaw: { ...law(4), sound: "t", expected: "sh" },
    },
  };
}

function toState(changes: Partial<StonesState> = {}): StonesState {
  return {
    phase: "dig",
    turn: 3,
    turnId: ME,
    hasTurned: false,
    lastTurnsLeft: null,
    columns: [0, 1, 2].map(toColumn),
    lastMove: null,
    revealed: [],
    readyIds: [],
    finalWords: [],
    partnerAnswered: 0,
    review: null,
    ...changes,
  };
}

function toGame(stones: StonesState): GameState {
  return {
    id: "game",
    roomId: "room",
    kind: "stones",
    revision: 1,
    status: "playing",
    invitedById: YUKI,
    players: [
      { id: ME, level: "N5", score: 0, lives: 0, hints: 0 },
      { id: YUKI, level: "N5", score: 0, lives: 0, hints: 0 },
    ],
    endsInMs: 60_000,
    turnMs: 60_000,
    winnerId: null,
    endReason: null,
    shiritori: null,
    hunt: null,
    karuta: null,
    rally: null,
    stones,
  };
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { gcTime: Infinity },
    mutations: { gcTime: Infinity },
  },
});

const toBoard = (state: StonesState) => (
  <QueryClientProvider client={queryClient}>
    <StonesBoard
      game={toGame(state)}
      state={state}
      myUserId={ME}
      partnerName="Yuki"
    />
  </QueryClientProvider>
);

function turned(changes: Partial<StonesState> = {}): StonesState {
  const columns = [0, 1, 2].map(toColumn);
  columns[0].stones[2] = { ...columns[0].stones[2], reading: "しん" };
  return toState({
    hasTurned: true,
    columns,
    lastMove: {
      playerId: ME,
      turned: { column: 0, stone: 2 },
      guess: null,
      timedOut: false,
    },
    ...changes,
  });
}

const waitForFlip = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 5)));

const press = (id: string) => fireEvent.press(screen.getByTestId(id));

beforeEach(async () => {
  jest.clearAllMocks();
  const answer = toGame(toState());
  for (const send of [
    turnStone,
    openColumn,
    endStonesTurn,
    continueStones,
    answerFinalWord,
  ]) {
    jest.mocked(send).mockResolvedValue(answer);
  }
  await i18n.changeLanguage("vi");
});

it("lets a player turn one stone before anything else", async () => {
  await render(toBoard(toState()));
  expect(screen.getByText("Chọn một phiến đá để lật")).toBeTruthy();
  expect(screen.queryByTestId("stones-end-turn")).toBeNull();
  await press("lock-0");
  expect(screen.queryByTestId("stones-send")).toBeNull();

  await press("stone-1-3");
  expect(turnStone).toHaveBeenCalledWith("room", {
    turn: 3,
    column: 1,
    stone: 3,
  });
});

it("builds the reading from tiles, with the marks already in the slots", async () => {
  await render(toBoard(turned()));
  expect(screen.getByText("Bạn lật 神 → しん")).toBeTruthy();
  await press("stone-1-0");
  expect(turnStone).not.toHaveBeenCalled();

  await press("lock-1");
  expect(screen.getByText("Đúng +6 · Sai thì Yuki +2")).toBeTruthy();
  await press("stones-tile-8");
  expect(screen.getByLabelText("Ô 1: で")).toBeTruthy();
  await press("stones-tile-4");
  await press("stones-send");
  expect(openColumn).not.toHaveBeenCalled();

  await press("stones-slot-1");
  expect(screen.getByLabelText("Ô 2 còn trống")).toBeTruthy();
  for (const tile of [1, 9, 7]) await press(`stones-tile-${tile}`);
  await press("stones-send");
  expect(openColumn).toHaveBeenCalledWith("room", {
    turn: 3,
    column: 1,
    answers: ["でんりう"],
  });
});

it("ends the turn without a guess", async () => {
  await render(toBoard(turned()));
  await press("stones-end-turn");
  expect(endStonesTurn).toHaveBeenCalledWith("room", 3);
});

it("shows what was heard before it counts", async () => {
  jest
    .mocked(readHeard)
    .mockResolvedValue({ readings: ["とんしつ", "そんしつ"] });
  await render(toBoard(turned()));
  await press("lock-0");
  await press("stones-speak");
  expect(mockStart).toHaveBeenCalled();
  await act(async () => mockHear(["豚室", "損失"]));

  expect(screen.getByTestId("stones-heard")).toHaveTextContent("とんしつ");
  expect(openColumn).not.toHaveBeenCalled();
  await press("stones-again");
  expect(mockStart).toHaveBeenCalledTimes(2);
  await act(async () => mockHear(["損失"]));
  await press("stones-send-heard");
  expect(openColumn).toHaveBeenCalledWith("room", {
    turn: 3,
    column: 0,
    answers: ["とんしつ", "そんしつ"],
  });
});

it("keeps a shut column closed and waits for the partner", async () => {
  const shut = turned();
  shut.columns[0].blockedIds = [ME];
  const { rerender } = await render(toBoard(shut));
  expect(screen.getByText("Bạn chờ 1 lượt")).toBeTruthy();
  await press("lock-0");
  expect(screen.queryByTestId("stones-send")).toBeNull();

  const theirs = turned({ turnId: YUKI, hasTurned: false });
  theirs.lastMove = {
    playerId: YUKI,
    turned: { column: 0, stone: 2 },
    guess: { column: 0, reading: "とんしつ", isRight: false, points: 2 },
    timedOut: false,
  };
  await rerender(toBoard(theirs));
  expect(
    screen.getByText("Yuki đọc 損失 là とんしつ: sai, bạn +2"),
  ).toBeTruthy();
  expect(screen.getByText("Yuki đang chọn đá…")).toBeTruthy();
  await press("stone-0-0");
  await press("lock-0");
  expect(turnStone).not.toHaveBeenCalled();
  expect(screen.queryByTestId("stones-send")).toBeNull();
});

it("may guess at once in the last turn", async () => {
  await render(toBoard(toState({ lastTurnsLeft: 2 })));
  await press("lock-2");
  expect(screen.getByTestId("stones-send")).toBeTruthy();
  await press("stones-close-pad");
  expect(screen.getByText("Bỏ qua lượt cuối")).toBeTruthy();
});

it("reads a stone aloud once, and not the one from before", async () => {
  const { rerender } = await render(toBoard(turned()));
  expect(mockPronounce).not.toHaveBeenCalled();
  const next = turned({ turn: 4, turnId: YUKI });
  next.columns[1].stones[0] = { ...next.columns[1].stones[0], reading: "しん" };
  next.lastMove = { ...next.lastMove!, turned: { column: 1, stone: 0 } };
  await rerender(toBoard(next));
  await rerender(toBoard({ ...next }));
  expect(mockPronounce.mock.calls).toEqual([["しん"]]);

  const columns = [open(next.columns[0], YUKI), ...next.columns.slice(1)];
  await rerender(
    toBoard({ ...next, columns, phase: "reveal", revealed: [0], turn: 5 }),
  );
  await waitForFlip();
  await rerender(toBoard({ ...next, columns, turn: 5 }));
  expect(mockPronounce.mock.calls).toEqual([["しん"], ["損失"]]);
});

it("explains an open column, with the false stone and the false friend", async () => {
  const columns = [0, 1, 2].map(toColumn);
  columns[0] = open(columns[0], YUKI);
  const state = toState({ columns, phase: "reveal", revealed: [0] });
  const { rerender } = await render(toBoard(state));
  await waitForFlip();
  const card = within(screen.getByTestId("stones-law-損失"));
  expect(card.getByText("Yuki mở được cột, +4")).toBeTruthy();
  expect(card.getByText("tổn thất")).toBeTruthy();
  expect(card.getByText("Ghi chú")).toBeTruthy();
  expect(card.getAllByText("đúng 101/131 chữ")).toHaveLength(4);
  expect(card.getByText("TH- ở đây đọc là t, không phải sh")).toBeTruthy();
  await press("stones-continue");
  expect(continueStones).toHaveBeenCalledWith("room", 3);

  await rerender(toBoard({ ...state, readyIds: [ME] }));
  expect(screen.getByText("Đang chờ Yuki…")).toBeTruthy();

  await rerender(toBoard({ ...state, phase: "dig", revealed: [] }));
  expect(screen.queryByTestId("stones-laws")).toBeNull();
  await press("lock-0");
  expect(screen.getByTestId("stones-laws")).toBeTruthy();
  await press("stones-close-laws");
  expect(screen.queryByTestId("stones-laws")).toBeNull();
});

it("plays the final round word by word", async () => {
  const columns = [0, 1, 2].map((index) => open(toColumn(index), ME));
  const word = (index: number) => ({ ...toColumn(index), result: null });
  const finalWords = [0, 1, 2].map(word).map((item) => ({
    word: item.word,
    syllables: item.syllables,
    slots: item.slots,
    tiles: item.tiles,
    result: item.result as StonesState["finalWords"][number]["result"],
  }));
  const state = toState({
    phase: "final",
    turnId: null,
    columns,
    finalWords,
    partnerAnswered: 1,
  });
  const { rerender } = await render(toBoard(state));
  expect(screen.getByText("Yuki: 1/3 từ")).toBeTruthy();
  for (const tile of [0, 1, 2, 3]) await press(`stones-tile-${tile}`);
  await press("stones-send");
  expect(answerFinalWord).toHaveBeenCalledWith("room", {
    index: 0,
    answers: ["そんしつ"],
  });

  const wrong = { ...ANSWER, given: "とんしつ", isRight: false };
  await rerender(
    toBoard({
      ...state,
      finalWords: [{ ...finalWords[0], result: wrong }, ...finalWords.slice(1)],
    }),
  );
  expect(screen.getByText("Chưa đúng")).toBeTruthy();
  expect(screen.getByText("Bạn đọc: とんしつ")).toBeTruthy();
  await press("stones-next-word");
  expect(screen.getByLabelText("Ô 1 còn trống")).toBeTruthy();

  const all = finalWords.map((item) => ({
    ...item,
    result: { ...ANSWER, given: null, isRight: false },
  }));
  await rerender(toBoard({ ...state, phase: "closing", finalWords: all }));
  expect(screen.getByText("Chưa kịp trả lời")).toBeTruthy();
  expect(screen.getByText("Hết vòng cuối, đang cộng điểm…")).toBeTruthy();
});

it("lists every word after the game", async () => {
  const word = (text: string, playerId: number | null, isRight: boolean) => ({
    ...ANSWER,
    word: text,
    syllables: ["Tổn", "Thất"],
    playerId,
    isRight,
  });
  await render(
    <StonesReview
      state={toState({
        review: {
          columns: [word("損失", null, false), word("公園", YUKI, true)],
          finals: [word("電気", ME, true), word("安心", YUKI, false)],
        },
      })}
      myUserId={ME}
      partnerName="Yuki"
    />,
  );
  expect(screen.getByText("Không ai mở")).toBeTruthy();
  expect(screen.getByText("Yuki mở")).toBeTruthy();
  expect(screen.getByLabelText("Đọc đúng")).toBeTruthy();
  expect(screen.getByLabelText("Chưa đọc được")).toBeTruthy();
  await fireEvent.press(screen.getByLabelText("Nghe 電気"));
  expect(mockPronounce).toHaveBeenCalledWith("電気");
});
