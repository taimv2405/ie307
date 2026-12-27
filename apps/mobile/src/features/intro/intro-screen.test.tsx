import { fireEvent, render, screen } from "@testing-library/react-native";

import { useAuthStore } from "@/lib/auth";
import i18n from "@/lib/i18n";

import { AppIntroScreen } from "./intro-screen";

jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  cubicBezier: () => "ease",
  useReducedMotion: () => true,
}));

jest.mock("react-native-svg", () => {
  const { View } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: View,
    Circle: View,
    Defs: View,
    LinearGradient: View,
    Path: View,
    Rect: View,
    Stop: View,
  };
});

jest.mock(
  "lucide-react-native",
  () => new Proxy({}, { get: () => () => null }),
);

jest.mock("nativewind", () => ({
  cssInterop: jest.fn(),
  useColorScheme: () => ({ colorScheme: "light" }),
  vars: jest.fn(),
}));

const press = (id: string) => fireEvent.press(screen.getByTestId(id));

describe("AppIntroScreen", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("vi");
    useAuthStore.setState({
      user: {
        id: "user-1",
        email: "newlearner@example.com",
        name: "Minh Anh",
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
        needsSetup: true,
      },
    });
  });

  it("greets a new learner, lets them explore chips, and finishes after all 4 slides", async () => {
    const onFinish = jest.fn();
    await render(<AppIntroScreen mode="onboarding" onFinish={onFinish} />);

    expect(screen.getByTestId("intro-welcome-pill")).toHaveTextContent(
      "Chào mừng Minh Anh!",
    );
    expect(screen.queryByTestId("intro-back")).toBeNull();

    // Tapping a highlight chip updates the live tip callout
    await press("intro-chip-climb-games");
    expect(screen.getByTestId("intro-tip-climb")).toHaveTextContent(
      /Chơi Nối từ \(Shiritori\)/,
    );

    // Step through slides 1 -> 2 -> 3 -> 4
    await press("intro-next");
    expect(screen.getByTestId("intro-back")).toBeTruthy();

    await press("intro-next");
    await press("intro-next");

    // Final slide shows "Thiết lập hồ sơ" and calls onFinish
    expect(screen.getByText("Thiết lập hồ sơ")).toBeTruthy();
    expect(onFinish).not.toHaveBeenCalled();

    await press("intro-next");
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("supports going back, jumping via pagination dots, and skipping", async () => {
    const onFinish = jest.fn();
    await render(<AppIntroScreen mode="onboarding" onFinish={onFinish} />);

    await press("intro-dot-1");
    expect(screen.getByTestId("intro-title-match")).toBeTruthy();

    await press("intro-dot-3");
    expect(screen.getByTestId("intro-title-study")).toBeTruthy();
    expect(screen.getByText("Thiết lập hồ sơ")).toBeTruthy();

    await press("intro-back");
    expect(screen.getByTestId("intro-title-exam")).toBeTruthy();
    expect(screen.getByText("Tiếp theo")).toBeTruthy();

    await press("intro-skip");
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("renders replay mode with close button and replay CTA", async () => {
    await i18n.changeLanguage("en");
    const onFinish = jest.fn();
    await render(<AppIntroScreen mode="replay" onFinish={onFinish} />);

    expect(screen.getByTestId("intro-welcome-pill")).toHaveTextContent(
      "App tour",
    );
    expect(screen.queryByTestId("intro-skip")).toBeNull();

    await press("intro-dot-3");
    expect(screen.getByText("Start learning")).toBeTruthy();

    await press("intro-close");
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
