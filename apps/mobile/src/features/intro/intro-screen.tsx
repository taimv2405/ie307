import { ArrowLeft, ArrowRight, Check, Sparkles, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import Animated from "react-native-reanimated";

import { Confetti } from "@/components/confetti";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAuthUser } from "@/lib/auth";
import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { useAppColors } from "@/lib/theme/app-theme";
import { cn } from "@/lib/utils";

import { IntroArtwork } from "./intro-artwork";
import { INTRO_SLIDES } from "./intro-slides";

const copyEnterForward = {
  from: { opacity: 0, transform: [{ translateX: 20 }] },
  to: { opacity: 1, transform: [{ translateX: 0 }] },
};

const copyEnterBack = {
  from: { opacity: 0, transform: [{ translateX: -20 }] },
  to: { opacity: 1, transform: [{ translateX: 0 }] },
};

const tipReveal = {
  from: { opacity: 0, transform: [{ translateY: 6 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};

type AppIntroScreenProps = {
  mode?: "onboarding" | "replay";
  onFinish: () => void;
};

/** Interactive, theme-synced onboarding tour shown after account creation or from Settings. */
export function AppIntroScreen({
  mode = "onboarding",
  onFinish,
}: AppIntroScreenProps) {
  const { t } = useTranslation();
  const user = useAuthUser();
  const colors = useAppColors();
  const ms = useMotionMs();

  const [step, setStep] = useState(0);
  const [isGoingBack, setIsGoingBack] = useState(false);
  const [selectedHighlight, setSelectedHighlight] = useState<
    Record<string, number>
  >({});

  const totalSteps = INTRO_SLIDES.length;
  const slide = INTRO_SLIDES[step] ?? INTRO_SLIDES[0];
  const isLast = step === totalSteps - 1;
  const displayName = user?.name.trim() ?? "";
  const greetingName =
    displayName.length > 18
      ? (displayName.split(/\s+/).at(-1) ?? displayName)
      : displayName;
  const selectedChipIndex = selectedHighlight[slide.id] ?? 0;
  const activeHighlight =
    slide.highlights[selectedChipIndex] ?? slide.highlights[0];

  function goTo(next: number) {
    const clamped = Math.max(0, Math.min(totalSteps - 1, next));
    setIsGoingBack(clamped < step);
    setStep(clamped);
  }

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (step > 0) {
          goTo(step - 1);
          return true;
        }
        if (mode === "replay") {
          onFinish();
          return true;
        }
        return false;
      },
    );
    return () => subscription.remove();
  });

  function handlePrimaryPress() {
    if (isLast) {
      onFinish();
    } else {
      goTo(step + 1);
    }
  }

  return (
    <ScreenContainer
      edges={["top", "left", "right", "bottom"]}
      className="bg-background"
    >
      {mode === "onboarding" && (
        <View
          aria-hidden
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            alignItems: "center",
            pointerEvents: "none",
          }}
        >
          <Confetti />
        </View>
      )}

      <View className="w-full max-w-xl flex-1 self-center">
        {/* Top bar: Welcome badge + Skip / Close */}
        <View className="flex-row items-center justify-between gap-2 px-5 pb-1 pt-2">
          <View className="flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5">
            <Icon as={Sparkles} size={14} className="text-primary" />
            <Text
              testID="intro-welcome-pill"
              className="text-xs font-extrabold text-foreground"
            >
              {mode === "onboarding" && greetingName.length > 0
                ? t("intro.welcomeUser", { name: greetingName })
                : t("intro.badge")}
            </Text>
          </View>

          {mode === "replay" ? (
            <Pressable
              role="button"
              testID="intro-close"
              aria-label={t("intro.close")}
              onPress={onFinish}
              className={cn(
                "h-10 w-10 items-center justify-center rounded-full border border-border bg-card active:bg-muted",
                Platform.select({
                  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                }),
              )}
            >
              <Icon as={X} size={18} />
            </Pressable>
          ) : (
            <Pressable
              role="button"
              testID="intro-skip"
              onPress={onFinish}
              className={cn(
                "h-10 items-center justify-center rounded-full px-3 active:bg-muted",
                Platform.select({
                  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                }),
              )}
            >
              <Text className="text-sm font-bold text-muted-foreground">
                {t("intro.skip")}
              </Text>
            </Pressable>
          )}
        </View>

        {/* Segmented progress bar matching SetupScreen */}
        <View
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-valuenow={step + 1}
          className="flex-row gap-1.5 px-5 py-2.5"
        >
          {INTRO_SLIDES.map((item, index) => (
            <View
              key={item.id}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
            >
              <Animated.View
                style={{
                  height: "100%",
                  width: index <= step ? "100%" : "0%",
                  transitionProperty: "width",
                  transitionDuration: ms(520),
                  transitionTimingFunction: LUCIAN_EASE,
                }}
              >
                <View className="flex-1 rounded-full bg-primary" />
              </Animated.View>
            </View>
          ))}
        </View>

        {/* Hero artwork + animated copy & interactive chips */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="flex-1"
          contentContainerClassName="grow justify-center gap-5 px-5 pb-2 pt-1"
        >
          <IntroArtwork slideId={slide.id} />

          <Animated.View
            key={slide.id}
            style={{
              animationName: isGoingBack ? copyEnterBack : copyEnterForward,
              animationDuration: ms(320),
              animationTimingFunction: LUCIAN_EASE,
              animationFillMode: "both",
            }}
            className="gap-3"
          >
            <View className="flex-row items-center gap-2">
              <View className="flex-row items-center gap-1.5 rounded-full bg-primary-container px-2.5 py-1">
                <Icon
                  as={slide.icon}
                  size={13}
                  strokeWidth={2.5}
                  className="text-primary-container-foreground"
                />
                <Text className="text-[11px] font-extrabold uppercase tracking-wider text-primary-container-foreground">
                  {t(slide.eyebrowKey)}
                </Text>
              </View>
              <Text className="text-xs font-extrabold text-muted-foreground">
                {`${step + 1} / ${totalSteps}`}
              </Text>
            </View>

            <Text
              role="heading"
              testID={`intro-title-${slide.id}`}
              className="text-2xl font-black leading-8 text-foreground"
            >
              {t(slide.titleKey)}
            </Text>

            <Text className="text-sm leading-5 text-muted-foreground">
              {t(slide.bodyKey)}
            </Text>

            {/* Interactive feature chips */}
            <View className="flex-row flex-wrap gap-2 pt-0.5">
              {slide.highlights.map((item, chipIndex) => {
                const isPicked = chipIndex === selectedChipIndex;
                return (
                  <Pressable
                    key={item.id}
                    role="tab"
                    testID={`intro-chip-${slide.id}-${item.id}`}
                    aria-selected={isPicked}
                    onPress={() =>
                      setSelectedHighlight((prev) => ({
                        ...prev,
                        [slide.id]: chipIndex,
                      }))
                    }
                    className={cn(
                      "flex-row items-center gap-1.5 rounded-full border px-3 py-1.5 active:opacity-80",
                      isPicked
                        ? "border-primary bg-primary"
                        : "border-border bg-card",
                      Platform.select({
                        web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                      }),
                    )}
                  >
                    <Icon
                      as={item.icon}
                      size={13}
                      strokeWidth={2.5}
                      className={
                        isPicked
                          ? "text-primary-foreground"
                          : "text-muted-foreground"
                      }
                    />
                    <Text
                      className={cn(
                        "text-xs font-bold",
                        isPicked
                          ? "text-primary-foreground"
                          : "text-foreground",
                      )}
                    >
                      {t(item.labelKey)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Live tip card for the selected highlight */}
            <Animated.View
              key={`${slide.id}-${activeHighlight.id}`}
              style={{
                animationName: tipReveal,
                animationDuration: ms(240),
                animationTimingFunction: LUCIAN_EASE,
                animationFillMode: "both",
              }}
              className="flex-row items-start gap-2.5 rounded-2xl border border-border bg-card px-3.5 py-3"
            >
              <View className="mt-0.5 h-6 w-6 items-center justify-center rounded-lg bg-primary-container">
                <Icon
                  as={activeHighlight.icon}
                  size={13}
                  strokeWidth={2.5}
                  className="text-primary-container-foreground"
                />
              </View>
              <Text
                testID={`intro-tip-${slide.id}`}
                className="flex-1 text-xs font-medium leading-5 text-muted-foreground"
              >
                {t(activeHighlight.tipKey)}
              </Text>
            </Animated.View>
          </Animated.View>
        </ScrollView>

        {/* Interactive animated pagination pills */}
        <View className="flex-row items-center justify-center gap-2 py-2.5">
          {INTRO_SLIDES.map((item, index) => {
            const isActive = index === step;
            return (
              <Pressable
                key={item.id}
                role="button"
                testID={`intro-dot-${index}`}
                aria-label={t("intro.goToSlide", { number: index + 1 })}
                onPress={() => goTo(index)}
                hitSlop={8}
              >
                <Animated.View
                  style={{
                    height: 8,
                    width: isActive ? 28 : 8,
                    borderRadius: 99,
                    backgroundColor: isActive ? colors.primary : colors.border,
                    transitionProperty: ["width", "backgroundColor"],
                    transitionDuration: ms(360),
                    transitionTimingFunction: LUCIAN_SPRING,
                  }}
                />
              </Pressable>
            );
          })}
        </View>

        {/* Bottom action controls */}
        <View className="flex-row items-center gap-3 px-5 pb-4 pt-1">
          {step > 0 && (
            <Button
              testID="intro-back"
              variant="secondary"
              aria-label={t("intro.back")}
              onPress={() => goTo(step - 1)}
              className="h-14 w-14 px-0 sm:h-14"
            >
              <Icon as={ArrowLeft} size={20} strokeWidth={2.5} />
            </Button>
          )}
          <Button
            testID="intro-next"
            onPress={handlePrimaryPress}
            className="h-14 flex-1 sm:h-14"
          >
            <Text>
              {isLast
                ? t(mode === "replay" ? "intro.doneReplay" : "intro.startSetup")
                : t("intro.next")}
            </Text>
            <Icon
              as={isLast ? (mode === "replay" ? Check : Sparkles) : ArrowRight}
              size={19}
              strokeWidth={2.5}
              className="text-primary-foreground"
            />
          </Button>
        </View>
      </View>
    </ScreenContainer>
  );
}
