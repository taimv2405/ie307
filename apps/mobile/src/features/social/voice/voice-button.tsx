// Lucian UX/UI Prompt #333 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#333

import { Mic, Send } from "lucide-react-native";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { Icon } from "@/components/ui/icon";

const HOLD_MS = 220;
const CANCEL_AT = -90;
const MAX_SLIDE = -120;

type VoiceButtonProps = {
  isRecording: boolean;
  isHeld: boolean;
  onStart: (isHeld: boolean) => void;
  onSend: () => void;
  onCancel: () => void;
};

/** Tap to record and tap again to send, or hold it down and let go to send. */
export function VoiceButton({
  isRecording,
  isHeld,
  onStart,
  onSend,
  onCancel,
}: VoiceButtonProps) {
  const { t } = useTranslation();
  const slide = useSharedValue(0);
  const grow = useSharedValue(1);
  // On the web, letting go also counts as a press.
  const heldRef = useRef(false);

  function hold() {
    heldRef.current = true;
    onStart(true);
  }

  function release(distance: number) {
    if (distance <= CANCEL_AT) onCancel();
    else onSend();
    setTimeout(() => {
      heldRef.current = false;
    }, 0);
  }

  const holding = usePanGesture({
    enabled: !isRecording || isHeld,
    activateAfterLongPress: HOLD_MS,
    onActivate: () => {
      "worklet";
      grow.set(withSpring(1.25));
      scheduleOnRN(hold);
    },
    onUpdate: (event) => {
      "worklet";
      slide.set(Math.max(MAX_SLIDE, Math.min(0, event.translationX)));
    },
    onDeactivate: (event) => {
      "worklet";
      scheduleOnRN(release, event.translationX);
    },
    onFinalize: () => {
      "worklet";
      slide.set(withSpring(0));
      grow.set(withSpring(1));
    },
  });
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: slide.get() }, { scale: grow.get() }],
  }));

  function press() {
    if (heldRef.current) return;
    if (isRecording) onSend();
    else onStart(false);
  }

  return (
    <GestureDetector gesture={holding}>
      <Animated.View style={style}>
        <Pressable
          role="button"
          testID="voice-button"
          aria-label={t(
            isRecording ? "social.chat.send" : "social.chat.voice.record",
          )}
          onPress={press}
        >
          <View className="h-12 w-12 items-center justify-center rounded-full bg-primary">
            <Icon
              as={isRecording ? Send : Mic}
              size={isRecording ? 20 : 22}
              className="text-primary-foreground"
            />
          </View>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}
