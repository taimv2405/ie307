import { useColorScheme } from "nativewind";
import { AccessibilityInfo, Platform } from "react-native";
import { toast, Toaster } from "sonner-native";

const ERROR_TOAST_DURATION_MS = 6000;

export function ToastOutlet() {
  const { colorScheme } = useColorScheme();

  return (
    <Toaster
      theme={colorScheme ?? "system"}
      position="bottom-center"
      // sonner-native's positioner has zero height, so on Android the toasts fall
      // outside its bounds and TalkBack can't reach them. Stretch it to the top.
      positionerStyle={{ top: 0 }}
    />
  );
}

export function showErrorToast(title: string, description?: string) {
  void AccessibilityInfo.getRecommendedTimeoutMillis(
    ERROR_TOAST_DURATION_MS,
  ).then((duration) => {
    toast.error(title, { description, duration });
  });

  // sonner-native relies on aria-live, which React Native supports only on Android,
  // so VoiceOver needs an explicit announcement.
  // Not yet verified on a real iOS device.
  if (Platform.OS === "ios") {
    AccessibilityInfo.announceForAccessibility(
      description ? `${title}. ${description}` : title,
    );
  }
}
