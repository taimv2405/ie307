import type {
  ChatPartner,
  GameState,
  KarutaOutcome,
  KarutaPair,
  KarutaState,
} from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import * as Speech from "expo-speech";
import type { ReactNode } from "react";
import { AppState, type AppStateStatus, Vibration } from "react-native";

import { showErrorToast } from "@/components/toast";
import { ApiError } from "@/lib/api";
import {
  checkKarutaTake,
  downloadKarutaClip,
  getReadyInKaruta,
  keepKarutaPair,
  sendKarutaCard,
  touchKarutaCard,
  uploadKarutaTake,
} from "@/lib/games/karuta-api";
import i18n from "@/lib/i18n";

import { KarutaBoard } from "./karuta-board";
import { KarutaReview } from "./karuta-review";
import { deleteTake } from "./take-file";

type Player = {
  play: jest.Mock;
  pause: jest.Mock;
  remove: jest.Mock;
  seekTo: jest.Mock;
  addListener: jest.Mock;
};
type MatGesture = {
  enabled: boolean;
  onBegin: (event: { x: number; y: number }) => void;
};

const mockPlayers = new Map<unknown, Player>();
const mockGesture: { current: MatGesture | null } = { current: null };
const mockSpeechEvents = new Map<string, (event: unknown) => void>();
const mockRecognizer = {
  isRecognitionAvailable: jest.fn(() => true),
  supportsRecording: jest.fn(() => true),
  requestPermissionsAsync: jest.fn(() =>
    Promise.resolve({ granted: true, canAskAgain: true }),
  ),
  addListener: (name: string, listener: (event: unknown) => void) => {
    mockSpeechEvents.set(name, listener);
    return { remove: () => mockSpeechEvents.delete(name) };
  },
  start: jest.fn(),
  stop: jest.fn(),
  abort: jest.fn(),
};
const mockSaveWord = jest.fn();
const mockConnection = { isUp: true };

jest.mock("react-native-reanimated", () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const { View } = jest.requireActual("react-native");
  const toShared = (initial: unknown) => {
    let value = initial;
    return { get: () => value, set: (next: unknown) => (value = next) };
  };
  return {
    __esModule: true,
    default: { View },
    cubicBezier: () => "ease",
    Easing: { out: () => "out", quad: "quad" },
    useReducedMotion: () => true,
    useSharedValue: (initial: unknown) =>
      React.useState(() => toShared(initial))[0],
    useAnimatedStyle: () => ({}),
    withSpring: (value: unknown) => value,
    withTiming: (value: unknown) => value,
  };
});
jest.mock("react-native-worklets", () => ({
  scheduleOnRN: (run: (...args: unknown[]) => void, ...args: unknown[]) =>
    run(...args),
}));
jest.mock("react-native-gesture-handler", () => ({
  GestureDetector: ({ children }: { children: ReactNode }) => children,
  usePanGesture: (config: MatGesture) => {
    mockGesture.current = config;
    return config;
  },
}));
jest.mock("react-native-svg", () => {
  const Empty = () => null;
  return new Proxy(
    { __esModule: true, default: Empty },
    {
      get: (target, key) => (key in target ? Reflect.get(target, key) : Empty),
    },
  );
});
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("@/components/user-avatar", () => ({ UserAvatar: () => null }));
jest.mock("@/components/toast", () => ({ showErrorToast: jest.fn() }));
jest.mock("@/lib/games/karuta-api");
jest.mock("@/lib/social/social-ws", () => ({
  useSocialPresenceStore: (select: (state: object) => unknown) =>
    select({ connected: mockConnection.isUp }),
}));
jest.mock("@/lib/learning", () => ({ useLearningCards: () => [] }));
jest.mock("@/lib/today", () => ({ useSaveWord: () => mockSaveWord }));
jest.mock("@/hooks/use-pronunciation", () => ({
  LOCALES: { ja: "ja" },
  hasVoice: () => Promise.resolve(true),
}));
jest.mock("expo-font", () => ({ useFonts: () => [true] }));
jest.mock("expo-speech", () => ({
  speak: jest.fn(),
  stop: jest.fn(() => Promise.resolve()),
  getAvailableVoicesAsync: () =>
    Promise.resolve([{ identifier: "ja-local", language: "ja-JP" }]),
}));
jest.mock("expo-audio", () => ({
  setAudioModeAsync: () => Promise.resolve(),
  createAudioPlayer: (source: unknown) => {
    const player: Player = {
      play: jest.fn(),
      pause: jest.fn(),
      remove: jest.fn(),
      seekTo: jest.fn(() => Promise.resolve()),
      addListener: jest.fn(() => ({ remove: jest.fn() })),
    };
    mockPlayers.set(source, player);
    return player;
  },
}));
jest.mock("../shiritori/use-japanese-speech", () => ({
  loadModule: () => Promise.resolve(mockRecognizer),
}));
jest.mock("./take-file", () => ({
  deleteTake: jest.fn(),
  deleteOldTakes: jest.fn(),
}));

const ME = 1;
const YUKI = 2;
const PARTNER: ChatPartner = {
  id: YUKI,
  name: "Yuki",
  avatarUrl: null,
  look: null,
  level: "N5",
  isOnline: true,
  city: null,
  isAi: false,
};

const toPair = (index: number): KarutaPair => ({
  id: `pair-${index}`,
  noun: "電話",
  nounReading: "でんわ",
  particle: "を",
  verb: `かける${index}`,
  verbReading: `かける${index}`,
  vi: `Gọi điện ${index}`,
  en: `call ${index}`,
});
const CARDS = Array.from({ length: 16 }, (_, index) => ({
  id: index,
  verb: toPair(index).verb,
  verbReading: toPair(index).verbReading,
  ownerId: index < 8 ? ME : YUKI,
  slot: index % 8,
}));
const CALL: NonNullable<KarutaState["call"]> = {
  lead: null,
  text: "電話を",
  reading: "でんわを",
  particle: "を",
  clipId: null,
};
const OUTCOME: KarutaOutcome = {
  pair: toPair(3),
  cardId: 3,
  situation: null,
  touches: [
    { playerId: ME, cardId: 3, timeMs: 1_120, isRight: true, isEarly: false },
    { playerId: YUKI, cardId: 3, timeMs: 1_440, isRight: true, isEarly: false },
  ],
  takenById: ME,
  aheadMs: 320,
  wonAtHome: false,
  faultIds: [],
};

function toGame(changes: Partial<KarutaState> = {}): GameState {
  return {
    id: "game",
    roomId: "room",
    kind: "karuta",
    revision: 1,
    status: "playing",
    invitedById: YUKI,
    players: [
      { id: ME, level: "N5", score: 8, lives: 0, hints: 0 },
      { id: YUKI, level: "N5", score: 8, lives: 0, hints: 0 },
    ],
    endsInMs: 40_000,
    turnMs: 40_000,
    winnerId: null,
    endReason: null,
    shiritori: null,
    hunt: null,
    stones: null,
    rally: null,
    karuta: {
      phase: "listen",
      half: 1,
      turn: 4,
      turnsLeft: 20,
      cards: CARDS,
      sides: [ME, YUKI].map((playerId) => ({
        playerId,
        start: 8,
        isReady: false,
        clips: 0,
      })),
      study: null,
      open: null,
      clipIds: [],
      call: null,
      myTouch: null,
      nearIds: [],
      outcome: null,
      sending: null,
      arrivedIds: [],
      review: null,
      ...changes,
    },
  };
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { gcTime: Infinity },
    mutations: { gcTime: Infinity },
  },
});

const toTree = (changes: Partial<KarutaState>, partner = PARTNER) => {
  const game = toGame(changes);
  return (
    <QueryClientProvider client={queryClient}>
      <KarutaBoard
        game={game}
        state={game.karuta!}
        myUserId={ME}
        partner={partner}
      />
    </QueryClientProvider>
  );
};

async function layOut() {
  await fireEvent(screen.getByTestId("karuta-mat"), "layout", {
    nativeEvent: { layout: { width: 360, height: 620 } },
  });
}

const speak = jest.mocked(Speech.speak);
const getSpoken = () => speak.mock.calls.map(([text]) => text);

async function startVoice() {
  await waitFor(() => expect(getSpoken()).toContain(CALL.text));
  const [, options] = speak.mock.calls.find(([text]) => text === CALL.text)!;
  await act(() => options!.onStart!());
}

const appStateListeners = new Set<(state: AppStateStatus) => void>();
let appState: AppStateStatus = "active";
Object.defineProperty(AppState, "currentState", { get: () => appState });

function setAppState(next: AppStateStatus) {
  appState = next;
  appStateListeners.forEach((listen) => listen(next));
}

const touchAt = (x: number, y: number) =>
  act(() => mockGesture.current!.onBegin({ x, y }));

beforeEach(async () => {
  await i18n.changeLanguage("vi");
  jest.clearAllMocks();
  mockPlayers.clear();
  queryClient.clear();
  appStateListeners.clear();
  appState = "active";
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, listen) => {
    const listener = listen as (state: AppStateStatus) => void;
    appStateListeners.add(listener);
    return { remove: () => appStateListeners.delete(listener) };
  });
  jest.spyOn(Vibration, "vibrate").mockImplementation();
  for (const send of [getReadyInKaruta, touchKarutaCard, sendKarutaCard]) {
    jest.mocked(send).mockReturnValue(new Promise(() => {}));
  }
  jest.mocked(downloadKarutaClip).mockResolvedValue("file:///clip.wav");
});

describe("while listening", () => {
  it("sends the card and the time since the voice started", async () => {
    await render(toTree({ call: CALL }));
    await layOut();
    await touchAt(30, 400);
    expect(touchKarutaCard).not.toHaveBeenCalled();

    await startVoice();
    await new Promise((resolve) => setTimeout(resolve, 60));
    await touchAt(30, 400);
    expect(touchKarutaCard).toHaveBeenCalledTimes(1);
    const [room, request] = jest.mocked(touchKarutaCard).mock.calls[0];
    expect(room).toBe("room");
    expect(request).toMatchObject({ turn: 4, cardId: 0, voice: "machine" });
    expect(request.reactionMs).toBeGreaterThanOrEqual(50);
    expect(request.reactionMs).toBeLessThan(5_000);
    expect(screen.getByTestId("karuta-hint")).toHaveTextContent(
      i18n.t("games.karuta.listen.touched"),
    );

    await touchAt(120, 400);
    expect(touchKarutaCard).toHaveBeenCalledTimes(1);
  });

  it("plays the recording of the rival when there is one", async () => {
    const changes = { clipIds: ["clip"] };
    await render(toTree({ ...changes, phase: "calm" }));
    await waitFor(() => expect(mockPlayers.has("file:///clip.wav")).toBe(true));
    const player = mockPlayers.get("file:///clip.wav")!;
    await screen.rerender(
      toTree({ ...changes, call: { ...CALL, clipId: "clip" } }),
    );
    await layOut();
    await waitFor(() => expect(player.play).toHaveBeenCalled());
    const [, listen] = player.addListener.mock.calls[0];
    await act(() => listen({ playing: true, currentTime: 0.2, error: null }));
    expect(screen.getByTestId("karuta-hint")).toHaveTextContent(
      i18n.t("games.karuta.listen.rival", { name: "Yuki" }),
    );
    await touchAt(30, 400);
    const [, request] = jest.mocked(touchKarutaCard).mock.calls[0];
    expect(request.voice).toBe("clip");
    expect(request.reactionMs).toBeGreaterThanOrEqual(200);
    expect(getSpoken()).not.toContain(CALL.text);
  });

  it("writes the call when the phone cannot speak", async () => {
    await render(toTree({ call: CALL }));
    await layOut();
    await waitFor(() => expect(getSpoken()).toContain(CALL.text));
    const [, options] = speak.mock.calls.find(([text]) => text === CALL.text)!;
    jest.spyOn(console, "error").mockImplementationOnce(() => {});
    await act(() => options!.onError!(new Error("no voice")));
    await waitFor(
      () =>
        expect(screen.getByTestId("karuta-written")).toHaveTextContent(
          CALL.text,
        ),
      { timeout: 3_000 },
    );
    await touchAt(30, 400);
    const [, request] = jest.mocked(touchKarutaCard).mock.calls[0];
    expect(request.voice).toBe("text");
  });

  it("writes no faster than the voice speaks when asked for text", async () => {
    const lead = { text: "暗いですね。", reading: "く".repeat(60) };
    await render(toTree({ call: { ...CALL, lead } }));
    await layOut();
    await waitFor(() => expect(getSpoken()).toContain(lead.text));
    const [, options] = speak.mock.calls.find(([text]) => text === lead.text)!;
    await act(() => options!.onStart!());
    await fireEvent.press(screen.getByTestId("karuta-written-switch"));
    const strip = screen.getByTestId("karuta-written");
    expect(strip).not.toHaveTextContent(/電話/);
  });

  it("asks again for a recording that did not arrive", async () => {
    jest.spyOn(console, "error").mockImplementationOnce(() => {});
    jest.mocked(downloadKarutaClip).mockRejectedValueOnce(new Error("offline"));
    await render(toTree({ phase: "calm", clipIds: ["clip"] }));
    await waitFor(
      () => expect(mockPlayers.has("file:///clip.wav")).toBe(true),
      {
        timeout: 4_000,
      },
    );
    expect(downloadKarutaClip).toHaveBeenCalledTimes(2);
  });

  it("reads a call that came while the app was away", async () => {
    setAppState("background");
    await render(toTree({ phase: "calm" }));
    await screen.rerender(toTree({ call: CALL }));
    await layOut();
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(getSpoken()).not.toContain(CALL.text);

    await act(() => setAppState("active"));
    await startVoice();
    await touchAt(30, 400);
    expect(touchKarutaCard).toHaveBeenCalledTimes(1);

    speak.mockClear();
    await act(() => setAppState("background"));
    await act(() => setAppState("active"));
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(getSpoken()).toEqual([]);
  });

  it("lets a screen reader touch a card, and say that none fits", async () => {
    await render(toTree({ call: CALL }));
    await layOut();
    await startVoice();
    const card = screen.getByRole("button", {
      name: i18n.t("games.karuta.card.theirs", {
        verb: "かける9",
        name: "Yuki",
      }),
    });
    expect(card).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("karuta-pass"));
    expect(touchKarutaCard).toHaveBeenCalledWith(
      "room",
      expect.objectContaining({ cardId: null }),
    );
    await fireEvent(card, "accessibilityAction", {
      nativeEvent: { actionName: "activate" },
    });
    expect(touchKarutaCard).toHaveBeenCalledTimes(1);
  });

  it("gives a card back that only nearly fits", async () => {
    await render(toTree({ call: CALL }));
    await layOut();
    await startVoice();
    await touchAt(30, 400);
    await screen.rerender(toTree({ call: CALL, nearIds: [0] }));
    expect(screen.getByTestId("karuta-hint")).toHaveTextContent(
      i18n.t("games.karuta.listen.near"),
    );
    await touchAt(30, 400);
    expect(touchKarutaCard).toHaveBeenCalledTimes(1);
    await touchAt(120, 400);
    expect(touchKarutaCard).toHaveBeenLastCalledWith(
      "room",
      expect.objectContaining({ cardId: 1 }),
    );
  });

  it("says when the connection is lost", async () => {
    mockConnection.isUp = false;
    await render(toTree({ call: CALL }));
    expect(screen.getByTestId("karuta-offline")).toBeOnTheScreen();
    mockConnection.isUp = true;
    await screen.rerender(toTree({ call: { ...CALL } }));
    expect(screen.queryByTestId("karuta-offline")).toBeNull();
  });

  it("asks again when the network drops a touch, not when it is late", async () => {
    jest
      .mocked(touchKarutaCard)
      .mockRejectedValueOnce(new Error("offline"))
      .mockRejectedValueOnce(new ApiError(409, "late"));
    await render(toTree({ call: CALL }));
    await layOut();
    await startVoice();
    await touchAt(30, 400);
    await waitFor(() => expect(touchKarutaCard).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.getByTestId("karuta-hint")).not.toHaveTextContent(
        i18n.t("games.karuta.listen.touched"),
      ),
    );
    expect(showErrorToast).not.toHaveBeenCalled();
  });
});

describe("after a reading", () => {
  const show = async (changes: Partial<KarutaOutcome>) => {
    await render(
      toTree({ phase: "result", outcome: { ...OUTCOME, ...changes } }),
    );
    await layOut();
    return screen.getByTestId("karuta-outcome");
  };

  it("says who was faster, and by how much", async () => {
    expect(await show({})).toHaveTextContent("Của bạn! Nhanh hơn 0,32 giây");
    expect(screen.getByText("Gọi điện 3")).toBeOnTheScreen();
    await waitFor(() => expect(getSpoken()).toContain("電話をかける3"));
  });

  it("says when the rival took it", async () => {
    expect(await show({ takenById: YUKI })).toHaveTextContent(
      "Yuki nhanh hơn 0,32 giây",
    );
  });

  it("buzzes for a wrong card", async () => {
    const headline = await show({
      takenById: null,
      aheadMs: null,
      faultIds: [ME],
      touches: [{ ...OUTCOME.touches[0], cardId: 5, isRight: false }],
    });
    expect(headline).toHaveTextContent(i18n.t("games.karuta.result.wrong"));
    expect(Vibration.vibrate).toHaveBeenCalled();
  });

  it("is silent while the app is away", async () => {
    setAppState("background");
    await show({ takenById: null, faultIds: [ME] });
    await act(() => new Promise((resolve) => setTimeout(resolve, 600)));
    expect(getSpoken()).toEqual([]);
    expect(Vibration.vibrate).not.toHaveBeenCalled();
  });

  it("stops speaking when the app goes away", async () => {
    await show({});
    await waitFor(() => expect(getSpoken()).toHaveLength(1));
    jest.mocked(Speech.stop).mockClear();
    await act(() => setAppState("background"));
    expect(Speech.stop).toHaveBeenCalled();
  });

  it("shows the finished situation with its meaning", async () => {
    await show({
      situation: {
        text: "ピザが食べたいな。お店に電話をかけよう",
        reading: "ぴざがたべたいな。おみせにでんわをかけよう",
        vi: "Thèm pizza quá. Gọi điện cho quán đi.",
        en: "I want pizza. Let's call the shop.",
      },
    });
    expect(
      screen.getByText("ピザが食べたいな。お店に電話をかけよう"),
    ).toBeOnTheScreen();
    expect(
      screen.getByText("Thèm pizza quá. Gọi điện cho quán đi."),
    ).toBeOnTheScreen();
  });

  it("lets only the sender pick, and only from the own side", async () => {
    const sending = { playerId: ME, count: 1 };
    await render(toTree({ phase: "send", outcome: OUTCOME, sending }));
    await layOut();
    expect(screen.getByTestId("karuta-notice")).toHaveTextContent(
      "Chọn 1 thẻ gửi sang sân Yuki",
    );
    await touchAt(30, 40);
    expect(sendKarutaCard).not.toHaveBeenCalled();
    await touchAt(30, 400);
    expect(sendKarutaCard).toHaveBeenCalledWith("room", {
      turn: 4,
      cardId: 0,
    });
  });
});

describe("before the match", () => {
  const study = Array.from({ length: 8 }, (_, index) => ({
    ...toPair(index),
    isRecorded: false,
  }));

  it("reads each pair, and goes on without recording", async () => {
    await render(toTree({ phase: "study", turn: 0, cards: [], study }));
    await waitFor(() => expect(getSpoken()).toContain("電話をかける0"));
    await fireEvent.press(screen.getByTestId("karuta-next"));
    expect(screen.getByTestId("karuta-meaning")).toHaveTextContent(
      "Gọi điện 1",
    );
    expect(screen.getByTestId("karuta-ready")).toHaveTextContent(
      i18n.t("games.karuta.study.skip"),
    );
    await fireEvent.press(screen.getByTestId("karuta-ready"));
    expect(getReadyInKaruta).toHaveBeenCalledWith("room", "study");
  });

  async function record(said: string) {
    await fireEvent.press(screen.getByTestId("karuta-record"));
    await waitFor(() => expect(mockRecognizer.start).toHaveBeenCalled());
    await act(async () => {
      mockSpeechEvents.get("result")!({ results: [{ transcript: said }] });
      mockSpeechEvents.get("audioend")!({ uri: "file:///take.wav" });
      mockSpeechEvents.get("end")!({});
      await Promise.resolve();
    });
  }

  it("sends a recording only when it is the right phrase", async () => {
    jest
      .mocked(checkKarutaTake)
      .mockResolvedValueOnce({ verdict: "wrongParticle" })
      .mockResolvedValueOnce({ verdict: "fits" });
    jest.mocked(uploadKarutaTake).mockResolvedValue({ verdict: "fits" });
    await render(toTree({ phase: "study", turn: 0, cards: [], study }));
    await record("電話が");
    const hint = screen.getByTestId("karuta-take-hint");
    await waitFor(() =>
      expect(hint).toHaveTextContent("Trợ từ chưa rõ. Đọc lại: 電話を"),
    );
    expect(uploadKarutaTake).not.toHaveBeenCalled();

    mockRecognizer.start.mockClear();
    await record("電話を");
    await waitFor(() =>
      expect(hint).toHaveTextContent(i18n.t("games.karuta.study.saved")),
    );
    expect(uploadKarutaTake).toHaveBeenCalledWith(
      "room",
      { pairId: "pair-0", heard: ["電話を"] },
      "file:///take.wav",
    );
  });

  it("keeps a recording that is still checked when moving on", async () => {
    let answer = (_: { verdict: "fits" }) => {};
    jest
      .mocked(checkKarutaTake)
      .mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    jest.mocked(uploadKarutaTake).mockResolvedValue({ verdict: "fits" });
    await render(toTree({ phase: "study", turn: 0, cards: [], study }));
    await record("電話を");
    await fireEvent.press(screen.getByTestId("karuta-next"));
    await act(() => answer({ verdict: "fits" }));
    await waitFor(() => expect(uploadKarutaTake).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(
        screen.getByLabelText(
          i18n.t("games.karuta.study.dotSaved", { index: 1 }),
        ),
      ).toBeOnTheScreen(),
    );
    expect(deleteTake).toHaveBeenCalledWith("file:///take.wav");
  });

  it("deletes a recording that is given up", async () => {
    await render(toTree({ phase: "study", turn: 0, cards: [], study }));
    await fireEvent.press(screen.getByTestId("karuta-record"));
    await waitFor(() => expect(mockRecognizer.start).toHaveBeenCalled());
    await fireEvent.press(screen.getByTestId("karuta-next"));
    expect(mockRecognizer.abort).toHaveBeenCalled();
    await act(() =>
      mockSpeechEvents.get("audioend")?.({ uri: "file:///half.wav" }),
    );
    expect(deleteTake).toHaveBeenCalledWith("file:///half.wav");
    expect(mockSpeechEvents.has("audioend")).toBe(false);
  });

  it("goes on when the microphone is refused", async () => {
    mockRecognizer.requestPermissionsAsync.mockResolvedValueOnce({
      granted: false,
      canAskAgain: false,
    });
    await render(toTree({ phase: "study", turn: 0, cards: [], study }));
    await fireEvent.press(screen.getByTestId("karuta-record"));
    await waitFor(() =>
      expect(screen.getByTestId("karuta-take-hint")).toHaveTextContent(
        i18n.t("games.karuta.problems.denied"),
      ),
    );
    expect(screen.getByTestId("karuta-ready")).toBeEnabled();
  });

  it("shows the first half of a card that is touched on the mat", async () => {
    const open = CARDS.map(({ id }) => ({ ...toPair(id), cardId: id }));
    await render(toTree({ phase: "memorize", turn: 0, open, study: null }));
    await layOut();
    await touchAt(30, 400);
    expect(screen.getByTestId("karuta-pair")).toHaveTextContent(/Gọi điện 0/);
    expect(getSpoken()).toContain("電話をかける0");
    await fireEvent.press(screen.getByTestId("karuta-start"));
    expect(getReadyInKaruta).toHaveBeenCalledWith("room", "memorize");
  });
});

it("keeps new pairs as review cards", async () => {
  const phrase = { id: "karuta-1-pair-1" };
  jest.mocked(keepKarutaPair).mockResolvedValue(phrase as never);
  const review = [0, 1, 2].map((index) => ({
    ...toPair(index),
    takenById: index === 0 ? ME : null,
    wasOnMat: true,
    myMs: index === 0 ? 1_050 : null,
    bestMs: index === 0 ? 1_050 : null,
    isRecord: index === 0,
    isNew: true,
  }));
  await render(
    <QueryClientProvider client={queryClient}>
      <KarutaReview
        roomId="room"
        state={toGame({ review }).karuta!}
        myUserId={ME}
        partnerName="Yuki"
      />
    </QueryClientProvider>,
  );
  expect(screen.getByText("1,05 giây")).toBeOnTheScreen();
  expect(screen.getByText("Kỷ lục mới!")).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("karuta-keep-all"));
  await waitFor(() => expect(mockSaveWord).toHaveBeenCalledTimes(2));
  expect(keepKarutaPair).toHaveBeenCalledWith("room", {
    pairId: "pair-1",
    meaningIn: "vi",
  });
});
