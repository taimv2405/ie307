// Lucian UX/UI Prompt #062 Â· MIT License (c) 2026 Seokwoooo
// https://lucianlabs.dev/uxui-prompt/#062

import { useEffect, useRef } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

import { usePressed } from "@/hooks/use-pressed";
import { LUCIAN_LIGHT, UX_EASE, UX_SPRING } from "@/lib/theme/lucian-tokens";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const WEB_STYLE_ID = "ie307-hide-native-password-reveal";

function hideNativeBrowserPasswordReveal() {
  if (Platform.OS !== "web" || typeof document === "undefined") return;
  if (document.getElementById(WEB_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = WEB_STYLE_ID;
  style.textContent = [
    'input[type="password"]::-ms-reveal,',
    'input[type="password"]::-ms-clear,',
    "input::-ms-reveal,",
    "input::-ms-clear {",
    "  display: none !important;",
    "}",
  ].join("\n");
  document.head.appendChild(style);
}

type PasswordEyeButtonProps = {
  visible: boolean;
  onToggle: () => void;
  accessibilityLabel: string;
  testID?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export function PasswordEyeButton({
  visible,
  onToggle,
  accessibilityLabel,
  testID,
  size = 20,
  style,
}: PasswordEyeButtonProps) {
  const reducedMotion = useReducedMotion();
  const didMountRef = useRef(false);
  const { pressed, pressHandlers } = usePressed();

  const lidScaleY = useSharedValue(1);
  const slashOffset = useSharedValue(visible ? 25 : 0);

  useEffect(() => {
    hideNativeBrowserPasswordReveal();
  }, []);

  useEffect(() => {
    const dur = reducedMotion ? 0 : 280;
    slashOffset.set(
      withTiming(visible ? 25 : 0, {
        duration: dur,
        easing: UX_EASE,
      }),
    );

    if (!didMountRef.current) {
      didMountRef.current = true;
      lidScaleY.set(1);
      return;
    }

    if (reducedMotion) {
      lidScaleY.set(1);
      return;
    }

    lidScaleY.set(
      withSequence(
        withTiming(0.22, { duration: 100, easing: UX_EASE }),
        withTiming(1, { duration: 220, easing: UX_SPRING }),
      ),
    );
  }, [visible, reducedMotion, lidScaleY, slashOffset]);

  const eyeLidStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: lidScaleY.value }],
  }));

  const slashAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: slashOffset.value,
  }));

  const strokeColor = visible ? LUCIAN_LIGHT.ink : LUCIAN_LIGHT.ink3;

  return (
    <Pressable
      testID={testID}
      role="button"
      accessibilityState={{ checked: visible }}
      accessibilityLabel={accessibilityLabel}
      onPress={onToggle}
      {...pressHandlers}
      hitSlop={6}
      style={[styles.button, pressed && styles.buttonPressed, style]}
    >
      <View style={[styles.iconFrame, { width: size, height: size }]}>
        <Animated.View style={[styles.layer, eyeLidStyle]}>
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
              d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z"
              stroke={strokeColor}
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle
              cx={12}
              cy={12}
              r={3}
              stroke={strokeColor}
              strokeWidth={1.9}
            />
          </Svg>
        </Animated.View>
        <View style={styles.layer} pointerEvents="none">
          <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <AnimatedPath
              d="M3.5 3.5l17 17"
              stroke={strokeColor}
              strokeWidth={1.9}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={25}
              animatedProps={slashAnimatedProps}
            />
          </Svg>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    marginRight: 4,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonPressed: {
    backgroundColor: LUCIAN_LIGHT.surface3,
  },
  iconFrame: {
    position: "relative",
  },
  layer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
});
