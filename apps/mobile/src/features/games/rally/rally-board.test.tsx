import {
  attachRally,
  createRallySentence,
  type GameState,
  judgeRally,
  type RallyArrow,
  type RallyPiece,
  type RallyState,
} from "@ie307/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Vibration } from "react-native";

import { showErrorToast } from "@/components/toast";
import { ApiError } from "@/lib/api";
import { actInRally, hitInRally, nextInRally } from "@/lib/games/games-api";
import i18n from "@/lib/i18n";

import { RallyBoard } from "./rally-board";
import { RallyRecap } from "./rally-recap";

const mockSpeak = jest.fn();

jest.mock("react-native-reanimated", () => {
  const { View } = jest.requireActual("react-native");
  const toShared = (initial: unknown) => {
    let value = initial;
    return { get: () => value, set: (next: unknown) => (value = next) };
  };
  return {
    __esModule: true,
    default: {
      View,
      createAnimatedComponent: () => () => null,
    },
    cubicBezier: () => "ease",
    useReducedMotion: () => true,
    useSharedValue: toShared,
    useAnimatedStyle: () => ({}),
    useAnimatedProps: () => ({}),
    withSpring: (value: unknown) => value,
  };
});
jest.mock("react-native-worklets", () => ({ scheduleOnRN: jest.fn() }));
jest.mock("react-native-gesture-handler", () => ({
  GestureDetector: ({ children }: { children: ReactNode }) => children,
  usePanGesture: () => ({}),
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
jest.mock("expo-image", () => ({ Image: () => null }));
jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);
jest.mock("@/components/toast", () => ({ showErrorToast: jest.fn() }));
jest.mock("@/lib/games/games-api");
jest.mock("@/hooks/use-pronunciation", () => ({
  usePronunciation: () => mockSpeak,
}));

const ME = 1;
const YUKI = 2;
const PLAIN = createRallySentence("eat", "cat", "fish");
const PASSIVE: RallyPiece = { type: "passive" };
const RED: RallyPiece = { type: "modifier", puppet: "redFish" };
const TURNED = attachRally(attachRally(PLAIN, RED), PASSIVE);

function toGame(changes: Partial<RallyState>): GameState {
  return {
    id: "game",
    roomId: "room",
    kind: "rally",
    revision: 1,
    status: "playing",
    invitedById: YUKI,
    players: [
      { id: ME, level: "N5", score: 0, lives: 0, hints: 0 },
      { id: YUKI, level: "N5", score: 1, lives: 0, hints: 0 },
    ],
    endsInMs: 40_000,
    turnMs: 40_000,
    winnerId: null,
    endReason: null,
    shiritori: null,
    hunt: null,
    stones: null,
    karuta: null,
    rally: {
      turn: 4,
      phase: "act",
      activeId: ME,
      hits: 1,
      sentence: TURNED,
      offers: null,
      sides: [
        { playerId: ME, goal: 3, owned: ["times"] },
        { playerId: YUKI, goal: 3, owned: ["causative"] },
      ],
      readyIds: [],
      past: [],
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

async function show(changes: Partial<RallyState> = {}, endsAt?: number) {
  const game = toGame(changes);
  await render(
    <QueryClientProvider client={queryClient}>
      <RallyBoard
        game={game}
        state={game.rally!}
        endsAt={endsAt ?? Date.now() + 40_000}
        myUserId={ME}
        partnerName="Yuki"
      />
    </QueryClientProvider>,
  );
  for (const id of ["rally-stage", "rally-play"]) {
    const stage = screen.queryByTestId(id);
    if (stage) {
      await fireEvent(stage, "layout", {
        nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 300 } },
      });
    }
  }
}

async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
}

async function draw(from: string, to: string, action: string) {
  await press(`rally-puppet-${from}`);
  await press(`rally-puppet-${to}`);
  await press(`rally-action-${action}`);
}

beforeEach(async () => {
  jest.clearAllMocks();
  jest.mocked(actInRally).mockResolvedValue(toGame({}));
  jest.mocked(hitInRally).mockResolvedValue(toGame({}));
  jest.mocked(nextInRally).mockResolvedValue(toGame({}));
  await i18n.changeLanguage("en");
});

describe("acting out", () => {
  it("draws an arrow with taps, stamps it and sends it", async () => {
    await show();
    expect(screen.getByRole("button", { name: "Act it out!" })).toBeDisabled();

    await draw("redFish", "catInBox", "eat");
    await press("rally-arrow-0");
    await press("rally-stamp-2");
    await press("rally-act");

    expect(actInRally).toHaveBeenCalledWith("room", {
      turn: 4,
      isTimeUp: false,
      arrows: [{ from: "redFish", to: "catInBox", action: "eat", stamp: 2 }],
    });
  });

  it("changes the action of an arrow, and deletes one or all of them", async () => {
    await show();
    await draw("redFish", "catInBox", "eat");
    await draw("redFish", "catInBox", "order");
    expect(screen.queryByTestId("rally-arrow-1")).toBeNull();
    expect(
      screen.getByLabelText(/the red fish → order → the cat in the box, ×1/),
    ).toBeTruthy();

    await draw("oni", "bigDog", "eat");
    await press("rally-arrow-0");
    await press("rally-arrow-delete");
    expect(screen.getByLabelText(/the ogre → eat → the big dog/)).toBeTruthy();
    await press("rally-clear");
    expect(screen.queryByTestId("rally-arrow-0")).toBeNull();
  });

  it("never links a puppet to itself, and closes the menu without an arrow", async () => {
    await show();
    await press("rally-puppet-oni");
    await press("rally-puppet-oni");
    expect(screen.queryByTestId("rally-actions")).toBeNull();
    await press("rally-puppet-oni");
    await press("rally-puppet-bigDog");
    await press("rally-menu-close");
    expect(screen.queryByTestId("rally-actions")).toBeNull();
    expect(screen.queryByTestId("rally-arrow-0")).toBeNull();
  });

  it("offers the order once somebody owns the causative, and hides the meaning", async () => {
    await show();
    await press("rally-puppet-oni");
    await press("rally-puppet-bigDog");
    const menu = within(screen.getByTestId("rally-actions"));
    expect(menu.getAllByRole("button")).toHaveLength(4);
    expect(menu.getByTestId("rally-action-eat")).toBeTruthy();
    expect(menu.getByTestId("rally-action-order")).toBeTruthy();
    expect(screen.queryByTestId("rally-meaning")).toBeNull();
    expect(screen.queryByTestId("rally-play")).toBeNull();
  });

  it("sends what is drawn when the time is up, and shakes on arrival", async () => {
    jest.useFakeTimers();
    const vibrate = jest.spyOn(Vibration, "vibrate").mockImplementation();
    await show({}, Date.now() + 5_000);
    await act(async () => jest.advanceTimersByTime(1_000));
    expect(vibrate).toHaveBeenCalledTimes(1);

    await draw("redFish", "catOnRoof", "eat");
    await act(async () => jest.advanceTimersByTime(4_100));
    expect(actInRally).toHaveBeenCalledWith(
      "room",
      expect.objectContaining({
        isTimeUp: true,
        arrows: [expect.objectContaining({ from: "redFish" })],
      }),
    );
    jest.useRealTimers();
  });

  it("stays quiet when the point is already over", async () => {
    jest
      .mocked(actInRally)
      .mockRejectedValue(new ApiError(409, "This move is not possible now"));
    await show();
    await draw("redFish", "catInBox", "eat");
    await press("rally-act");
    expect(actInRally).toHaveBeenCalled();
    expect(showErrorToast).not.toHaveBeenCalled();
  });
});

describe("attaching", () => {
  const attaching: Partial<RallyState> = {
    phase: "attach",
    hits: 0,
    sentence: PLAIN,
    offers: [PASSIVE, RED, { type: "companion", noun: "dog" }],
  };

  it("shows what the new sentence means before it is sent", async () => {
    await show(attaching);
    expect(screen.getByText("Your serve: pick a piece to add")).toBeTruthy();
    expect(screen.getByText("A cat eats a fish.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Serve" })).toBeDisabled();

    await press("rally-offer-0");
    expect(screen.getByText("A cat is eaten by a fish.")).toBeTruthy();
    await press("rally-chunk-ni");
    await press("rally-chunk-ga");
    await press("rally-hit");
    expect(hitInRally).toHaveBeenCalledWith("room", {
      turn: 4,
      offer: 0,
      order: ["ni", "ga"],
    });
  });

  it("says why an order is not possible and keeps the old one", async () => {
    await show(attaching);
    await press("rally-offer-2");
    await press("rally-chunk-companion");
    await press("rally-chunk-wo");
    expect(screen.getByText(/cannot stand right behind/)).toBeTruthy();
    await press("rally-hit");
    expect(hitInRally).toHaveBeenCalledWith(
      "room",
      expect.objectContaining({ offer: 2, order: ["ga", "companion", "wo"] }),
    );
  });

  it("keeps the order that was chosen before the piece", async () => {
    await show(attaching);
    await press("rally-chunk-wo");
    await press("rally-chunk-ga");
    await press("rally-offer-1");
    await press("rally-offer-0");
    await press("rally-hit");
    expect(hitInRally).toHaveBeenCalledWith(
      "room",
      expect.objectContaining({ offer: 0, order: ["ni", "ga"] }),
    );
  });

  it("may be sent without a piece when nothing fits", async () => {
    await show({ ...attaching, offers: [] });
    await press("rally-hit");
    expect(hitInRally).toHaveBeenCalledWith(
      "room",
      expect.objectContaining({ offer: null, order: ["ga", "wo"] }),
    );
  });
});

describe("waiting", () => {
  it("shows the meaning of the own sentence, but not of one that comes back", async () => {
    await show({ activeId: YUKI });
    expect(screen.getByText("Yuki is acting out your sentence…")).toBeTruthy();
    expect(screen.getByText("A cat is eaten by the red fish.")).toBeTruthy();

    await screen.unmount();
    await show({ activeId: YUKI, phase: "attach" });
    expect(
      screen.getByText("Yuki got it right and is adding a piece…"),
    ).toBeTruthy();
    expect(screen.queryByTestId("rally-meaning")).toBeNull();
    expect(screen.queryByTestId("rally-offers")).toBeNull();
  });
});

describe("the reveal", () => {
  const drawn: RallyArrow[] = [
    { from: "catInBox", to: "redFish", action: "eat", stamp: 1 },
  ];
  const lost: Partial<RallyState> = {
    phase: "reveal",
    past: [
      {
        sentence: TURNED,
        winnerId: YUKI,
        loserId: ME,
        arrows: drawn,
        mistake: judgeRally(TURNED, drawn),
        gained: "passive",
      },
    ],
  };

  it("names the mistake, shows both events and the piece that is kept", async () => {
    await show(lost);
    expect(screen.getByText("You lose this point")).toBeTruthy();
    expect(
      screen.getByText("Wrong doer. Look at に: it is the red fish."),
    ).toBeTruthy();
    expect(screen.getByText("A cat is eaten by the red fish.")).toBeTruthy();
    expect(
      screen.getByLabelText("the cat in the box → eat → the red fish, ×1"),
    ).toBeTruthy();
    expect(
      within(screen.getByTestId("rally-gained")).getByText("〜られる"),
    ).toBeTruthy();
    await press("rally-next");
    expect(nextInRally).toHaveBeenCalledWith("room", { turn: 4 });
  });

  it("waits for the partner, and tells who won a rally without a mistake", async () => {
    await show({
      ...lost,
      readyIds: [ME],
      past: [{ ...lost.past![0], winnerId: ME, loserId: YUKI, mistake: null }],
    });
    expect(screen.getByText(/The point is yours/)).toBeTruthy();
    expect(screen.getByText("Waiting for Yuki…")).toBeTruthy();
    await press("rally-next");
    expect(nextInRally).not.toHaveBeenCalled();
  });

  it("lists the sentences, verbs and pieces after the game", async () => {
    await render(<RallyRecap state={toGame(lost).rally!} myUserId={ME} />);
    expect(screen.getByText("Point lost")).toBeTruthy();
    expect(screen.getByText("〜られる")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("Hear 食べる"));
    expect(mockSpeak).toHaveBeenCalledWith("食べる");
  });
});

it("explains the special pieces and who owns them", async () => {
  await show();
  expect(screen.getByTestId("rally-sign-mine-times-owned")).toBeTruthy();
  expect(screen.getByTestId("rally-sign-theirs-causative-owned")).toBeTruthy();
  await press("rally-shelf");
  expect(
    within(screen.getByTestId("rally-guide")).getByText("〜てから"),
  ).toBeTruthy();
});
