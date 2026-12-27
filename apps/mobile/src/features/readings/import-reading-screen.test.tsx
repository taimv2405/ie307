import type { Reading } from "@ie307/contracts";
import TextRecognition, {
  TextRecognitionScript,
} from "@react-native-ml-kit/text-recognition";
import { fireEvent, render, screen } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";

import { ImportReadingScreen } from "./import-reading-screen";

const mockMutate = jest.fn();

jest.mock("expo-clipboard", () => ({
  getStringAsync: jest.fn(),
}));

jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

jest.mock("@react-native-ml-kit/text-recognition", () => ({
  __esModule: true,
  default: { recognize: jest.fn() },
  TextRecognitionScript: {
    LATIN: "Latin",
    JAPANESE: "Japanese",
  },
}));

jest.mock("@/lib/learning/learning-language", () => ({
  useLearningLanguage: () => "ja",
}));

jest.mock("expo-image", () => ({
  Image: () => null,
}));

jest.mock("expo-router", () => ({
  router: { replace: jest.fn() },
  Stack: { Title: () => null },
}));

jest.mock("lucide-react-native", () => ({
  Camera: () => null,
  Check: () => null,
  CheckCircle2: () => null,
  ClipboardPaste: () => null,
  ImagePlus: () => null,
  Trash2: () => null,
  X: () => null,
}));

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

jest.mock("nativewind", () => ({
  cssInterop: jest.fn(),
  useColorScheme: () => ({ colorScheme: "light" }),
  vars: jest.fn(),
}));

jest.mock("@/components/toast", () => ({
  showErrorToast: jest.fn(),
}));

jest.mock("./use-readings", () => ({
  useCreateReading: () => ({
    mutate: mockMutate,
    isPending: false,
  }),
}));

describe("ImportReadingScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("pastes clipboard text, lets user fix OCR typos, and submits cleaned text", async () => {
    jest
      .mocked(Clipboard.getStringAsync)
      .mockResolvedValue("The rnan read a b00k.");
    mockMutate.mockImplementation(
      (
        _input: unknown,
        options?: { onSuccess?: (reading: Reading) => void },
      ) => {
        options?.onSuccess?.({
          id: 42,
          title: "Page 1",
          createdAt: "2026-12-20T05:00:00.000Z",
          sentences: [{ id: 1, sortOrder: 0, text: "The man read a book." }],
        });
      },
    );

    await render(<ImportReadingScreen />);

    await fireEvent.press(screen.getByText("readings.import.sourcePaste"));

    const editor = await screen.findByDisplayValue("The rnan read a b00k.");

    await fireEvent.changeText(
      screen.getByPlaceholderText("readings.import.titlePlaceholder"),
      "Page 1",
    );
    await fireEvent.changeText(editor, "The man read a book.");

    await fireEvent.press(screen.getByText("readings.import.save"));

    expect(mockMutate).toHaveBeenCalledWith(
      { title: "Page 1", text: "The man read a book." },
      expect.any(Object),
    );
    expect(router.replace).toHaveBeenCalledWith("/readings/42");
  });

  it("scans Japanese text from gallery using ML Kit Japanese script", async () => {
    jest
      .mocked(ImagePicker.requestMediaLibraryPermissionsAsync)
      .mockResolvedValue({
        granted: true,
        canAskAgain: true,
        expires: "never",
        status: "granted",
      } as ImagePicker.MediaLibraryPermissionResponse);
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file:///tmp/kanji-page.jpg" }],
    } as ImagePicker.ImagePickerResult);
    jest.mocked(TextRecognition.recognize).mockResolvedValue({
      text: "今日はいい天気です。学校へ行きます。",
      blocks: [],
    });

    await render(<ImportReadingScreen />);

    await fireEvent.press(screen.getByText("readings.import.sourceGallery"));

    await screen.findByDisplayValue("今日はいい天気です。学校へ行きます。");

    expect(TextRecognition.recognize).toHaveBeenCalledWith(
      "file:///tmp/kanji-page.jpg",
      TextRecognitionScript.JAPANESE,
    );
  });
});
