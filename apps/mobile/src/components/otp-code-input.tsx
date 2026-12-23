// Lucian UX/UI Prompt #406 Â· MIT License (c) 2026 Seokwoooo Â· https://lucianlabs.dev/uxui-prompt/#406

import { type ComponentRef, useEffect, useRef, useState } from "react";
import {
  StyleSheet,
  TextInput,
  type TextInputKeyPressEvent,
  View,
} from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

import {
  LUCIAN_FOCUS_HALO,
  LUCIAN_LIGHT,
  U062_SHAKE_EASE,
  UX_EASE,
  UX_SPRING,
  WEB_NO_OUTLINE,
} from "@/lib/theme/lucian-tokens";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const DIGIT_COUNT = 6;
const SLOT_INDICES = [0, 1, 2, 3, 4, 5] as const;

export type OtpStatus = "idle" | "busy" | "error" | "verified";

type OtpCodeInputProps = {
  status: OtpStatus;
  errorSignal: number;
  onComplete: (code: string) => void;
  onTyping?: () => void;
};

type OtpSlotProps = {
  index: number;
  value: string;
  focused: boolean;
  popToken: number;
  status: OtpStatus;
  reducedMotion: boolean;
  inputRef: (node: ComponentRef<typeof TextInput> | null) => void;
  onFocus: () => void;
  onBlur: () => void;
  onChangeText: (text: string) => void;
  onKeyPress: (event: TextInputKeyPressEvent) => void;
};

function OtpSlot({
  index,
  value,
  focused,
  popToken,
  status,
  reducedMotion,
  inputRef,
  onFocus,
  onBlur,
  onChangeText,
  onKeyPress,
}: OtpSlotProps) {
  const glyphY = useSharedValue(0);
  const glyphScale = useSharedValue(1);
  const glyphOpacity = useSharedValue(1);

  const boxWaveY = useSharedValue(0);
  const boxMergeX = useSharedValue(0);
  const boxMergeScale = useSharedValue(1);
  const boxOpacity = useSharedValue(1);

  // Digit pop-in animation (#406 u406-pop)
  useEffect(() => {
    if (popToken === 0 || !value || reducedMotion) {
      glyphY.set(0);
      glyphScale.set(1);
      glyphOpacity.set(1);
      return;
    }
    glyphY.set(10);
    glyphScale.set(0.4);
    glyphOpacity.set(0);
    glyphY.set(withTiming(0, { duration: 450, easing: UX_SPRING }));
    glyphScale.set(withTiming(1, { duration: 450, easing: UX_SPRING }));
    glyphOpacity.set(withTiming(1, { duration: 280, easing: UX_EASE }));
  }, [popToken, value, reducedMotion, glyphY, glyphScale, glyphOpacity]);

  // Checking wave (#406 u406-wave) & merge into checkmark (#406 is-merge)
  useEffect(() => {
    if (status === "busy") {
      if (!reducedMotion) {
        boxWaveY.set(
          withDelay(
            index * 70,
            withRepeat(
              withSequence(
                withTiming(-4, { duration: 320, easing: UX_EASE }),
                withTiming(0, { duration: 480, easing: UX_EASE }),
              ),
              -1,
              false,
            ),
          ),
        );
      }
    } else {
      cancelAnimation(boxWaveY);
      boxWaveY.set(withTiming(0, { duration: reducedMotion ? 0 : 180 }));
    }

    if (status === "verified") {
      const targetX = (2.5 - index) * 50;
      const delayMs = reducedMotion
        ? 0
        : Math.round(Math.abs(2.5 - index) * 70);
      boxMergeX.set(
        withDelay(
          delayMs,
          withTiming(targetX, {
            duration: reducedMotion ? 0 : 550,
            easing: UX_SPRING,
          }),
        ),
      );
      boxMergeScale.set(
        withDelay(
          delayMs,
          withTiming(0.35, {
            duration: reducedMotion ? 0 : 550,
            easing: UX_SPRING,
          }),
        ),
      );
      boxOpacity.set(
        withDelay(
          delayMs,
          withTiming(0, { duration: reducedMotion ? 0 : 300 }),
        ),
      );
    } else {
      boxMergeX.set(withTiming(0, { duration: reducedMotion ? 0 : 250 }));
      boxMergeScale.set(withTiming(1, { duration: reducedMotion ? 0 : 250 }));
      boxOpacity.set(withTiming(1, { duration: reducedMotion ? 0 : 200 }));
    }

    return () => {
      cancelAnimation(boxWaveY);
    };
  }, [
    status,
    index,
    reducedMotion,
    boxWaveY,
    boxMergeX,
    boxMergeScale,
    boxOpacity,
  ]);

  const boxAnimStyle = useAnimatedStyle(() => ({
    opacity: boxOpacity.value,
    transform: [
      { translateX: boxMergeX.value },
      { translateY: boxWaveY.value },
      { scale: boxMergeScale.value },
    ],
  }));

  const glyphAnimStyle = useAnimatedStyle(() => ({
    opacity: status === "verified" ? 0 : glyphOpacity.value,
    transform: [{ translateY: glyphY.value }, { scale: glyphScale.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.box,
        Boolean(value) && styles.boxFilled,
        focused && status !== "error" && styles.boxFocused,
        focused && status !== "error" && LUCIAN_FOCUS_HALO,
        status === "error" && styles.boxError,
        status === "verified" && styles.boxVerified,
        boxAnimStyle,
      ]}
    >
      <TextInput
        ref={inputRef}
        testID={`otp-digit-${index}`}
        value={value}
        onChangeText={onChangeText}
        onKeyPress={onKeyPress}
        onFocus={onFocus}
        onBlur={onBlur}
        keyboardType="number-pad"
        inputMode="numeric"
        autoComplete={index === 0 ? "one-time-code" : "off"}
        textContentType={index === 0 ? "oneTimeCode" : "none"}
        selectTextOnFocus
        editable={status === "idle" || status === "error"}
        accessibilityLabel={`Digit ${index + 1}`}
        caretHidden={false}
        style={[styles.hiddenInput, WEB_NO_OUTLINE]}
      />
      <Animated.Text
        pointerEvents="none"
        style={[styles.glyph, glyphAnimStyle]}
      >
        {value}
      </Animated.Text>
    </Animated.View>
  );
}

export function OtpCodeInput({
  status,
  errorSignal,
  onComplete,
  onTyping,
}: OtpCodeInputProps) {
  const reducedMotion = useReducedMotion();

  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [popTokens, setPopTokens] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  const inputRefs = useRef<(ComponentRef<typeof TextInput> | null)[]>([
    null,
    null,
    null,
    null,
    null,
    null,
  ]);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const rowShakeX = useSharedValue(0);
  const checkScale = useSharedValue(0.2);
  const checkOpacity = useSharedValue(0);
  const checkOffset = useSharedValue(32);

  useEffect(() => {
    const id = setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 80);
    return () => {
      clearTimeout(id);
      for (const timerId of timersRef.current) {
        clearTimeout(timerId);
      }
      timersRef.current = [];
    };
  }, []);

  // Shake & auto-clear on wrong code (#406 u406-shake)
  useEffect(() => {
    if (errorSignal === 0) return;
    if (!reducedMotion) {
      rowShakeX.set(
        withSequence(
          withTiming(-8, { duration: 70, easing: U062_SHAKE_EASE }),
          withTiming(7, { duration: 90, easing: U062_SHAKE_EASE }),
          withTiming(-4, { duration: 90, easing: U062_SHAKE_EASE }),
          withTiming(2, { duration: 90, easing: U062_SHAKE_EASE }),
          withTiming(0, { duration: 110, easing: U062_SHAKE_EASE }),
        ),
      );
    }
    const clearId = setTimeout(
      () => {
        setDigits(["", "", "", "", "", ""]);
        setFocusedIndex(0);
        inputRefs.current[0]?.focus();
      },
      reducedMotion ? 250 : 650,
    );
    timersRef.current.push(clearId);
  }, [errorSignal, reducedMotion, rowShakeX]);

  // Checkmark circle pop & draw when verified (#406 u406-ck)
  useEffect(() => {
    if (status === "verified") {
      checkScale.set(
        reducedMotion
          ? 1
          : withDelay(180, withTiming(1, { duration: 600, easing: UX_SPRING })),
      );
      checkOpacity.set(
        reducedMotion ? 1 : withDelay(180, withTiming(1, { duration: 200 })),
      );
      checkOffset.set(
        reducedMotion
          ? 0
          : withDelay(450, withTiming(0, { duration: 450, easing: UX_EASE })),
      );
    } else {
      checkScale.set(0.2);
      checkOpacity.set(0);
      checkOffset.set(32);
    }
  }, [status, reducedMotion, checkScale, checkOpacity, checkOffset]);

  function fillFrom(startIndex: number, rawText: string) {
    if (status === "busy" || status === "verified") return;
    onTyping?.();

    const clean = rawText.replace(/\D/g, "");
    if (!clean) {
      setDigits((prev) => {
        const next = [...prev];
        next[startIndex] = "";
        return next;
      });
      return;
    }

    const old = digits[startIndex] ?? "";
    let toInsert = clean;
    if (old && clean.length === 2 && clean.includes(old)) {
      toInsert = clean.startsWith(old) ? clean.slice(1) : clean.slice(0, 1);
    }

    const start = toInsert.length >= DIGIT_COUNT ? 0 : startIndex;
    const nextDigits = [...digits];
    const changedIndices: number[] = [];

    for (let i = 0; i < toInsert.length && start + i < DIGIT_COUNT; i += 1) {
      nextDigits[start + i] = toInsert[i] ?? "";
      changedIndices.push(start + i);
    }

    setDigits(nextDigits);
    setPopTokens((prev) => {
      const next = [...prev];
      for (const idx of changedIndices) {
        next[idx] = (next[idx] ?? 0) + 1;
      }
      return next;
    });

    const firstEmpty = nextDigits.indexOf("");
    if (firstEmpty < 0) {
      setFocusedIndex(-1);
      inputRefs.current[DIGIT_COUNT - 1]?.blur();
      onComplete(nextDigits.join(""));
    } else {
      const nextFocus = Math.max(
        firstEmpty,
        Math.min(DIGIT_COUNT - 1, start + toInsert.length),
      );
      setFocusedIndex(nextFocus);
      inputRefs.current[nextFocus]?.focus();
    }
  }

  function handleKeyPress(index: number, event: TextInputKeyPressEvent) {
    if (status === "busy" || status === "verified") return;
    if (event.nativeEvent.key === "Backspace") {
      if (digits[index]) {
        setDigits((prev) => {
          const next = [...prev];
          next[index] = "";
          return next;
        });
      } else if (index > 0) {
        setDigits((prev) => {
          const next = [...prev];
          next[index - 1] = "";
          return next;
        });
        setFocusedIndex(index - 1);
        inputRefs.current[index - 1]?.focus();
      }
    }
  }

  const rowAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: rowShakeX.value }],
  }));

  const checkWrapStyle = useAnimatedStyle(() => ({
    opacity: checkOpacity.value,
    transform: [{ scale: checkScale.value }],
  }));

  const checkAnimatedProps = useAnimatedProps(() => ({
    strokeDashoffset: checkOffset.value,
  }));

  return (
    <View style={styles.stage}>
      <Animated.View style={[styles.row, rowAnimStyle]}>
        {SLOT_INDICES.map((index) => (
          <OtpSlot
            key={index}
            index={index}
            value={digits[index] ?? ""}
            focused={focusedIndex === index}
            popToken={popTokens[index] ?? 0}
            status={status}
            reducedMotion={reducedMotion}
            inputRef={(node) => {
              inputRefs.current[index] = node;
            }}
            onFocus={() => setFocusedIndex(index)}
            onBlur={() =>
              setFocusedIndex((prev) => (prev === index ? -1 : prev))
            }
            onChangeText={(text) => fillFrom(index, text)}
            onKeyPress={(event) => handleKeyPress(index, event)}
          />
        ))}
      </Animated.View>

      {/* Merged checkmark circle (#406 u406-ck) */}
      <Animated.View
        pointerEvents="none"
        style={[styles.checkCircleWrap, checkWrapStyle]}
      >
        <Svg width={60} height={60} viewBox="0 0 60 60">
          <Circle cx={30} cy={30} r={30} fill={LUCIAN_LIGHT.mint} />
          <AnimatedPath
            d="M18 30.5l8 8L42.5 22"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={3.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={32}
            animatedProps={checkAnimatedProps}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    position: "relative",
    width: "100%",
    minHeight: 68,
    alignItems: "center",
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  box: {
    position: "relative",
    width: 42,
    height: 54,
    borderRadius: 12,
    backgroundColor: LUCIAN_LIGHT.surface,
    borderWidth: 1.5,
    borderColor: LUCIAN_LIGHT.line2,
    alignItems: "center",
    justifyContent: "center",
  },
  boxFilled: {
    borderColor: LUCIAN_LIGHT.ink3,
  },
  boxFocused: {
    borderColor: LUCIAN_LIGHT.accent,
  },
  boxError: {
    borderColor: LUCIAN_LIGHT.danger,
    backgroundColor: LUCIAN_LIGHT.dangerTint,
  },
  boxVerified: {
    backgroundColor: LUCIAN_LIGHT.mint,
    borderColor: LUCIAN_LIGHT.mint,
  },
  hiddenInput: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    textAlign: "center",
    fontSize: 22,
    color: "transparent",
    padding: 0,
  },
  glyph: {
    fontSize: 22,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink,
    fontVariant: ["tabular-nums"],
  },
  checkCircleWrap: {
    position: "absolute",
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
  },
});
