import type { MaryState } from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router, useIsFocused } from "expo-router";
import { useReducedMotion, withTiming } from "react-native-reanimated";

import i18n from "@/lib/i18n";
import {
  answerMaryInvite,
  closeLook,
  fetchRoomMary,
  guessPlace,
  inviteToMary,
  leaveMary,
  markMarySeen,
  openLook,
  placeMary,
  takeListen,
} from "@/lib/mary/mary-api";
import { useMaryGames } from "@/lib/mary/mary-games";
import { playCall, playEffect } from "@/lib/mary/mary-sounds";
import { pickUp, useMaryCalls } from "@/lib/mary/mary-stage";
import { TEST_RECORD, toTestMary } from "@/lib/mary/test-mary";
import { useCallAudio } from "@/lib/mary/use-call-audio";
import { canWhisper, useWhisper } from "@/lib/mary/use-whisper";

import { MaryScreen } from "./mary-screen";

jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  cubicBezier: () => "ease",
  useReducedMotion: jest.fn(() => true),
  useSharedValue: (initial: number) => {
    let value = initial;
    return {
      get: () => value,
      set: (next: number) => {
        value = next;
      },
    };
  },
  useAnimatedStyle: () => ({}),
  useAnimatedReaction: () => undefined,
  cancelAnimation: () => undefined,
  withDecay: () => 0,
  withTiming: jest.fn(() => 7),
  Easing: { out: () => undefined, cubic: undefined },
}));
jest.mock("react-native-worklets", () => ({ scheduleOnRN: jest.fn() }));
jest.mock("react-native-gesture-handler", () => ({
  GestureDetector: ({ children }: { children: React.ReactNode }) => children,
  usePanGesture: () => ({}),
}));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: jest.requireActual("react-native").View,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("expo-status-bar", () => ({ StatusBar: () => null }));
jest.mock("expo-navigation-bar", () => ({ NavigationBar: () => null }));
jest.mock("expo-router", () => ({
  router: { canGoBack: () => true, back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ roomId: "room" }),
  useIsFocused: jest.fn(() => true),
}));
jest.mock("@/lib/notifications/open-room", () => ({ useOpenRoom: jest.fn() }));
jest.mock("@/lib/auth", () => ({
  useAuthUser: () => ({ id: "1", name: "An", avatarUrl: null, look: null }),
}));
jest.mock("@/components/user-avatar", () => ({ UserAvatar: () => null }));
jest.mock("@/components/toast", () => ({ showErrorToast: jest.fn() }));
jest.mock("@/hooks/use-pronunciation", () => ({
  usePronunciation: () => jest.fn(),
}));
jest.mock("@/lib/games/room-games", () => ({
  useRoomGames: () => ({ data: { record: { wins: 1, losses: 2, draws: 0 } } }),
}));
jest.mock("@/lib/social/social-api", () => ({
  fetchChatRoomDetail: () =>
    Promise.resolve({
      room: { status: "active", partner: { id: 2, name: "Kenji" } },
      messages: [],
    }),
}));
jest.mock("@/lib/mary/mary-api");
jest.mock("@/lib/mary/mary-sounds", () => ({
  playEffect: jest.fn(() => jest.fn()),
  playCall: jest.fn(() => jest.fn()),
  sayLine: jest.fn(() => jest.fn()),
  setEarpiece: jest.fn(() => Promise.resolve()),
  hasJapaneseVoice: () => Promise.resolve(true),
}));
jest.mock("@/lib/mary/use-call-audio", () => ({ useCallAudio: jest.fn() }));
jest.mock("@/lib/mary/use-whisper", () => ({
  canWhisper: jest.fn(),
  useWhisper: jest.fn(),
}));

const HAND = ["airport", "station", "zoo"] as const;
const CALL = {
  candidateIds: [...HAND],
  isRecording: true,
  listensLeft: 3,
};
const start = jest.fn();
const stop = jest.fn();
let queryClient: QueryClient;

function whisperState(state: ReturnType<typeof useWhisper>["state"]) {
  jest.mocked(useWhisper).mockReturnValue({
    state,
    failures: 0,
    start,
    stop,
    cancel: jest.fn(),
    reset: jest.fn(),
  });
}

async function show(game: MaryState | null) {
  jest.mocked(fetchRoomMary).mockResolvedValue({ game });
  await render(
    <QueryClientProvider client={queryClient}>
      <MaryScreen />
    </QueryClientProvider>,
  );
  await act(() => Promise.resolve());
  const map = screen.queryByTestId("mary-map");
  if (map) {
    await fireEvent(map, "layout", {
      nativeEvent: { layout: { width: 360, height: 400 } },
    });
  }
}

beforeEach(async () => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retry: false } },
  });
  useMaryGames.setState({ entries: {} });
  useMaryCalls.setState({ pickedUp: new Set(), putOff: new Set() });
  await i18n.changeLanguage("en");
  whisperState({ phase: "idle", problem: null, heard: "" });
  jest.mocked(markMarySeen).mockReturnValue(new Promise(() => undefined));
  jest.mocked(canWhisper).mockResolvedValue(true);
  jest.mocked(useCallAudio).mockReturnValue({
    isSuccess: true,
    isPending: false,
    isError: false,
    data: {
      voice: { kind: "recording", uri: "file:///a.wav" },
      backgroundUri: "file:///b.m4a",
      writtenLine: null,
    },
  } as unknown as ReturnType<typeof useCallAudio>);
});

afterEach(() => {
  queryClient.clear();
  jest.useRealTimers();
});

it("goes back to the chat when there is no game", async () => {
  await show(null);
  await act(() => jest.advanceTimersByTimeAsync(50));
  expect(router.back).toHaveBeenCalled();
});

it("lets the invited one choose who will call", async () => {
  await show(toTestMary({ status: "invited", phase: null, invitedById: 2 }));
  await fireEvent.press(screen.getByTestId("haunting-cat"));
  jest.mocked(answerMaryInvite).mockResolvedValue(toTestMary({ revision: 2 }));
  await fireEvent.press(screen.getByTestId("mary-accept"));
  expect(answerMaryInvite).toHaveBeenCalledWith("room", {
    accept: true,
    haunting: "cat",
  });
});

describe("placing", () => {
  const placing = () => toTestMary({ me: { hand: [...HAND] } });

  it("offers three places by name and has the phone say the line", async () => {
    await show(placing());
    expect(screen.getByText("空港")).toBeTruthy();
    expect(screen.getAllByText("New word")).toHaveLength(3);

    await fireEvent.press(screen.getByTestId("mary-hand-airport"));
    expect(
      screen.getByText("Moshi moshi, watashi Merī. Ima, kūkō ni iru no."),
    ).toBeTruthy();
    jest.mocked(placeMary).mockResolvedValue(
      toTestMary({
        revision: 2,
        me: { placed: { placeId: "airport", isRecording: false } },
      }),
    );
    await fireEvent.press(screen.getByTestId("mary-machine"));
    expect(placeMary).toHaveBeenCalledWith(expect.anything(), "airport");
    expect(screen.getByTestId("mary-waiting")).toBeTruthy();
  });

  it("speaks the line of the lost cat to somebody who chose it", async () => {
    const game = placing();
    await show({ ...game, partner: { ...game.partner, haunting: "cat" } });
    await fireEvent.press(screen.getByTestId("mary-hand-zoo"));
    expect(screen.getByText(/Tama da yo/)).toBeTruthy();
  });

  it.each([
    ["records on after a tap, even on a slow phone", 80, 0],
    ["records only while the button is held", 1500, 1],
  ])("%s", async (_name, heldMs, stops) => {
    await show(placing());
    await fireEvent.press(screen.getByTestId("mary-hand-airport"));
    await fireEvent(screen.getByTestId("mary-record"), "pressIn", {
      nativeEvent: { timestamp: 5_000 },
    });
    await act(() => jest.advanceTimersByTimeAsync(900));
    await fireEvent(screen.getByTestId("mary-record"), "pressOut", {
      nativeEvent: { timestamp: 5_000 + heldMs },
    });
    expect(start).toHaveBeenCalledTimes(1);
    expect(stop).toHaveBeenCalledTimes(stops);
  });

  it.each([
    ["noPlace", "The place was not clear. Say it more slowly."],
    ["notWhole", "The place was clear, but the whole line is needed."],
    ["blocked", "The microphone is blocked in the settings of your phone."],
  ] as const)("says what is wrong: %s", async (problem, text) => {
    whisperState({ phase: "idle", problem, heard: "" });
    await show(placing());
    await fireEvent.press(screen.getByTestId("mary-hand-airport"));
    expect(screen.getByText(text)).toBeTruthy();
    expect(Boolean(screen.queryByTestId("mary-open-settings"))).toBe(
      problem === "blocked",
    );
  });

  it("offers only the voice of the phone without speech recognition", async () => {
    jest.mocked(canWhisper).mockResolvedValue(false);
    await show(placing());
    await fireEvent.press(screen.getByTestId("mary-hand-airport"));
    expect(screen.queryByTestId("mary-record")).toBeNull();
    expect(screen.getByTestId("mary-machine")).toBeTruthy();
  });
});

describe("answering", () => {
  const answering = (changes = {}) =>
    toTestMary({ phase: "answering", me: { call: CALL, ...changes } });

  it("waits to be picked up, then plays the whisper by itself", async () => {
    await show(answering());
    expect(screen.queryByTestId("mary-listening")).toBeNull();
    jest.mocked(takeListen).mockResolvedValue({
      ...answering({ call: { ...CALL, listensLeft: 2 } }),
      revision: 2,
    });
    await fireEvent.press(screen.getByTestId("mary-pick-up"));
    await act(() => jest.advanceTimersByTimeAsync(1_000));
    expect(playCall).toHaveBeenCalledWith(
      expect.objectContaining({
        voice: { kind: "recording", uri: "file:///a.wav" },
        isEarpiece: true,
        level: "N5",
      }),
    );
    expect(screen.getByText("A real voice · 2 listens left")).toBeTruthy();
    expect(screen.getByText("Hold the phone to your ear")).toBeTruthy();
  });

  it("stays silent below another screen", async () => {
    jest.mocked(useIsFocused).mockReturnValue(false);
    pickUp("game:1:call");
    await show(answering());
    await act(() => jest.advanceTimersByTimeAsync(2_000));
    expect(takeListen).not.toHaveBeenCalled();
    jest.mocked(useIsFocused).mockReturnValue(true);
  });

  it("does not use up another listen when the screen is opened again", async () => {
    pickUp("game:1:call");
    await show(answering({ call: { ...CALL, listensLeft: 2 } }));
    await act(() => jest.advanceTimersByTimeAsync(2_000));
    expect(takeListen).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("mary-play"));
    expect(takeListen).toHaveBeenCalledTimes(1);
  });

  it("shows pictures without any name and sends the marked place", async () => {
    pickUp("game:1:call");
    await show(answering());
    expect(screen.queryByText("空港")).toBeNull();
    expect(screen.queryByText("駅")).toBeNull();
    expect(screen.getByTestId("mary-guess")).toBeDisabled();

    await fireEvent.press(screen.getByTestId("map-place-station"));
    expect(screen.getByTestId("mary-candidate-2")).toBeChecked();
    jest.mocked(guessPlace).mockResolvedValue(
      toTestMary({
        revision: 2,
        phase: "answering",
        me: { calls: [TEST_RECORD] },
      }),
    );
    await fireEvent.press(screen.getByTestId("mary-guess"));
    expect(guessPlace).toHaveBeenCalledWith(expect.anything(), "station");
    expect(screen.getByTestId("mary-reveal")).toBeTruthy();
  });

  it("writes the whisper down when the phone has no Japanese voice", async () => {
    pickUp("game:1:call");
    jest.mocked(useCallAudio).mockReturnValue({
      isSuccess: true,
      data: {
        voice: null,
        backgroundUri: null,
        writtenLine: "もしもし、わたしメリー。",
      },
    } as unknown as ReturnType<typeof useCallAudio>);
    const machine = { ...CALL, isRecording: false };
    jest.mocked(takeListen).mockResolvedValue({
      ...answering({ call: { ...machine, listensLeft: 2 } }),
      revision: 2,
    });
    await show(answering({ call: machine }));
    await act(() => jest.advanceTimersByTimeAsync(1_000));
    expect(screen.getByText("もしもし、わたしメリー。")).toBeTruthy();
    expect(screen.queryByTestId("mary-loudspeaker")).toBeNull();
  });
});

describe("the result of a round", () => {
  it("names the place and waits for the other one", async () => {
    await show(
      toTestMary({ phase: "answering", me: { calls: [TEST_RECORD] } }),
    );
    expect(screen.getByTestId("mary-outcome-right")).toBeTruthy();
    expect(screen.getAllByText("空港").length).toBeGreaterThan(0);
    expect(screen.getByText("Kenji is still listening…")).toBeTruthy();
    expect(screen.queryByTestId("mary-continue")).toBeNull();
    expect(playEffect).toHaveBeenCalledWith("slam");
  });

  it("goes on when it has been read", async () => {
    const wrong = { ...TEST_RECORD, answerId: null, isRight: false };
    await show(
      toTestMary({
        pace: "slow",
        round: 2,
        me: { distance: 4, calls: [wrong], hand: [...HAND] },
        partner: { calls: [TEST_RECORD] },
      }),
    );
    expect(screen.getByTestId("mary-outcome-late")).toBeTruthy();
    expect(playEffect).toHaveBeenCalledWith("steps");
    jest
      .mocked(markMarySeen)
      .mockResolvedValue(
        toTestMary({ revision: 2, round: 2, me: { hand: [...HAND] } }),
      );
    await fireEvent.press(screen.getByTestId("mary-continue"));
    expect(markMarySeen).toHaveBeenCalledWith(
      expect.objectContaining({ round: 1 }),
      false,
    );
    expect(screen.getByTestId("mary-placing")).toBeTruthy();
  });
});

describe("looking behind", () => {
  const looking = (status: "called" | "searching") =>
    toTestMary({
      phase: "looking",
      round: 5,
      me: {
        distance: 0,
        look: {
          status,
          angle: status === "searching" ? 180 : null,
          endsInMs: 8_000,
        },
      },
    });

  it("starts with her last call", async () => {
    pickUp("game:5:behind");
    await show(looking("called"));
    expect(screen.getByLabelText("もしもし、私メリー。")).toBeTruthy();
    expect(screen.getByLabelText("今、あなたの後ろにいるの。")).toBeTruthy();
    jest
      .mocked(openLook)
      .mockResolvedValue({ ...looking("searching"), revision: 2 });
    await fireEvent.press(screen.getByTestId("mary-turn-around"));
    expect(screen.getByTestId("mary-look-room")).toBeTruthy();
  });

  it("finds her with the turn buttons", async () => {
    jest.mocked(closeLook).mockResolvedValue({
      ...toTestMary({ phase: "result", round: 5, me: { distance: 1 } }),
      revision: 3,
    });
    await show(looking("searching"));
    const figure = () =>
      screen.getAllByTestId("mary-figure", { includeHiddenElements: true })[1];
    await fireEvent.press(figure());
    expect(closeLook).not.toHaveBeenCalled();
    for (let turn = 0; turn < 4; turn += 1) {
      await fireEvent.press(screen.getByTestId("mary-turn-right"));
    }
    await fireEvent.press(figure());
    expect(closeLook).toHaveBeenCalledWith(expect.anything(), 160);
    expect(screen.getByText("見つけた！")).toBeTruthy();
    await act(() => jest.advanceTimersByTimeAsync(2_000));
    expect(screen.queryByTestId("mary-look-room")).toBeNull();
  });

  it("adds up quick presses while it is still turning", async () => {
    jest.mocked(useReducedMotion).mockReturnValue(false);
    jest.mocked(closeLook).mockReturnValue(new Promise(() => undefined));
    await show(looking("searching"));
    for (let turn = 0; turn < 4; turn += 1) {
      await fireEvent.press(screen.getByTestId("mary-turn-right"));
    }
    expect(jest.mocked(withTiming).mock.calls.map(([to]) => to)).toEqual([
      40, 80, 120, 160,
    ]);
    jest.mocked(useReducedMotion).mockReturnValue(true);
  });

  it("scares only once while the server is out of reach", async () => {
    jest.mocked(closeLook).mockReturnValue(new Promise(() => undefined));
    await show(looking("searching"));
    await act(() => jest.advanceTimersByTimeAsync(8_100));
    expect(screen.getByTestId("mary-scare")).toBeTruthy();
    await act(() => jest.advanceTimersByTimeAsync(3_500));
    expect(screen.queryByTestId("mary-scare")).toBeNull();
    expect(screen.queryByTestId("mary-look-room")).toBeNull();
    expect(closeLook).toHaveBeenCalledTimes(1);
  });

  it("ends with a scare when time runs out", async () => {
    jest.mocked(closeLook).mockResolvedValue({
      ...toTestMary({
        status: "finished",
        phase: null,
        endReason: "caught",
        winnerId: 2,
        me: { distance: 0, isCaught: true },
      }),
      revision: 3,
    });
    await show(looking("searching"));
    await act(() => jest.advanceTimersByTimeAsync(8_100));
    expect(closeLook).toHaveBeenCalledWith(expect.anything(), null);
    expect(screen.getByTestId("mary-scare")).toBeTruthy();
    await act(() => jest.advanceTimersByTimeAsync(700));
    expect(playEffect).toHaveBeenCalledWith("scare");
    await act(() => jest.advanceTimersByTimeAsync(2_500));
    expect(screen.getByTestId("mary-over")).toBeTruthy();
  });
});

describe("the end", () => {
  const over = (me: Partial<MaryState["me"]> = {}) =>
    toTestMary({
      status: "finished",
      phase: null,
      endsInMs: null,
      endReason: "farther",
      winnerId: 1,
      me: { calls: [TEST_RECORD], score: 1, seenRound: 1, ...me },
    });

  it("shows who won, every word, and starts again", async () => {
    await show(over());
    expect(screen.getByTestId("mary-result")).toHaveTextContent("You won!");
    expect(screen.getByTestId("mary-word-airport")).toBeTruthy();
    expect(markMarySeen).toHaveBeenCalledWith(expect.anything(), true);
    jest
      .mocked(inviteToMary)
      .mockResolvedValue(
        toTestMary({ id: "next", status: "invited", phase: null }),
      );
    await fireEvent.press(screen.getByTestId("mary-again"));
    expect(inviteToMary).toHaveBeenCalledWith("room", {
      pace: "live",
      haunting: "ghost",
    });
    expect(screen.getByTestId("mary-invite")).toBeTruthy();
  });

  it("hugs instead of scaring those who chose the cat", async () => {
    await show({
      ...over({ isCaught: true, distance: 0, haunting: "cat" }),
      endReason: "caught",
      winnerId: 2,
    });
    await act(() => jest.advanceTimersByTimeAsync(10));
    expect(screen.getByText("Tama jumps into your arms!")).toBeTruthy();
    expect(playEffect).not.toHaveBeenCalledWith("scare");
  });
});

it("asks before leaving and gives the game up", async () => {
  await show(toTestMary({ pace: "slow" }));
  await fireEvent.press(screen.getByTestId("mary-menu"));
  expect(screen.getByTestId("mary-quiet")).toBeTruthy();
  jest.mocked(leaveMary).mockResolvedValue(
    toTestMary({
      revision: 2,
      status: "finished",
      phase: null,
      endReason: "left",
      winnerId: 2,
    }),
  );
  await fireEvent.press(screen.getByTestId("mary-leave"));
  expect(leaveMary).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId("game-leave-confirm"));
  expect(screen.getByText("You left the game.")).toBeTruthy();
});
