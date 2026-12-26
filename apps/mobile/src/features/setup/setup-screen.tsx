// Lucian UX/UI Prompt #063 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#063

import {
  type Drawing,
  type InterestId,
  type JlptLevel,
  MAX_INTERESTS,
} from "@ie307/contracts";
import { router } from "expo-router";
import { ArrowLeft, Shuffle } from "lucide-react-native";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import Animated from "react-native-reanimated";

import { InterestChips } from "@/components/interest-chips";
import { NameCard } from "@/components/name-card/name-card";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { type AuthUser, useAuthUser } from "@/lib/auth";
import { useSaveProfile } from "@/lib/auth/use-save-profile";
import { toAppLanguage } from "@/lib/i18n";
import { getCityName } from "@/lib/location/cities";
import { logger } from "@/lib/logger";
import { LUCIAN_EASE, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { type Answer, AnswerChips } from "./answer-chips";
import { AvatarStep } from "./avatar-step";
import { CityStep } from "./city-step";
import { LevelStep } from "./level-step";
import { drawPictures } from "./pictures";
import { toFirstLook } from "./to-first-look";

const QUESTIONS = ["level", "city", "interests", "avatar"] as const;
const MAX_CARD_WIDTH = 380;
const SCREEN_PADDING = 40;

const comeUp = {
  from: { opacity: 0, transform: [{ translateY: 50 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};
const comeDown = {
  from: { opacity: 0, transform: [{ translateY: -40 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};

export function SetupScreen() {
  const user = useAuthUser();
  // Gone for a moment when the learner signs out from another tab.
  return user && <Setup key={user.id} user={user} />;
}

/** The first questions, one at a time. Every one of them can be skipped. */
function Setup({ user }: { user: AuthUser }) {
  const { t, i18n } = useTranslation();
  const { width } = useWindowDimensions();
  const ms = useMotionMs();
  const saveProfile = useSaveProfile();
  const [step, setStep] = useState(0);
  const [isGoingBack, setIsGoingBack] = useState(false);
  const [level, setLevel] = useState<JlptLevel | null>(null);
  const [interests, setInterests] = useState<InterestId[]>([]);
  const [pictures, setPictures] = useState(drawPictures);
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorText, setErrorText] = useState("");

  function goTo(next: number) {
    setIsGoingBack(next < step);
    setStep(next);
    setErrorText("");
  }

  useEffect(() => {
    if (step === 0) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      setIsGoingBack(true);
      setStep(step - 1);
      return true;
    });
    return () => back.remove();
  }, [step]);

  async function finish(path: "/" | "/match") {
    setIsSaving(true);
    setErrorText("");
    try {
      await saveProfile({
        ...(level && { jlptLevel: level }),
        ...(interests.length > 0 && { interests }),
        ...(drawing && { look: toFirstLook(drawing) }),
        finishSetup: true,
      });
      router.replace(path);
    } catch (error) {
      logger.error("could not save the first answers", error);
      setErrorText(t("settings.profile.saveFailed"));
      setIsSaving(false);
    }
  }

  const question = QUESTIONS.at(step);
  const isAnswered = {
    level: level !== null,
    city: user.city !== null,
    interests: interests.length > 0,
    avatar: drawing !== null || user.avatarUrl !== null,
  };

  const answers: Answer[] = [];
  if (level) answers.push({ step: 0, text: level });
  if (user.city) {
    const language = toAppLanguage(i18n.resolvedLanguage);
    answers.push({ step: 1, text: getCityName(user.city, language).name });
  }
  if (interests.length > 0) {
    const names = interests.slice(0, 2).map((id) => t(`interests.${id}`));
    const more = interests.length - names.length;
    answers.push({
      step: 2,
      text: names.join(", ") + (more > 0 ? ` +${more}` : ""),
    });
  }
  if (drawing) answers.push({ step: 3, text: t("setup.avatar.chip") });
  const otherAnswers = answers.filter((answer) => answer.step !== step);

  const questionTexts: Record<
    (typeof QUESTIONS)[number],
    { title: string; body: string }
  > = {
    level: { title: t("setup.level.title"), body: t("setup.level.body") },
    city: { title: t("social.place.title"), body: t("social.place.body") },
    interests: {
      title: t("setup.interests.title"),
      body: t("setup.interests.body", { max: MAX_INTERESTS }),
    },
    avatar: { title: t("setup.avatar.title"), body: t("setup.avatar.body") },
  };
  const fields: Record<(typeof QUESTIONS)[number], ReactNode> = {
    level: (
      <LevelStep
        value={level}
        onPick={(picked) => {
          setLevel(picked);
          goTo(step + 1);
        }}
      />
    ),
    city: <CityStep city={user.city} />,
    interests: (
      <InterestChips
        label={t("setup.interests.title")}
        value={interests}
        max={MAX_INTERESTS}
        onChange={setInterests}
      />
    ),
    avatar: (
      <AvatarStep
        user={user}
        pictures={pictures}
        value={drawing}
        onPick={setDrawing}
        onShuffle={() => setPictures(drawPictures())}
      />
    ),
  };

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <View className="w-full max-w-xl flex-1 self-center">
        <View className="h-12 flex-row items-center gap-2 px-5">
          {step > 0 && (
            <Pressable
              role="button"
              testID="setup-back"
              aria-label={t("setup.back")}
              disabled={isSaving}
              onPress={() => goTo(step - 1)}
              className={cn(
                "-ml-3 h-11 w-11 items-center justify-center rounded-full active:bg-muted",
                Platform.select({
                  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                }),
              )}
            >
              <Icon as={ArrowLeft} size={22} />
            </Pressable>
          )}
          <View
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={QUESTIONS.length}
            aria-valuenow={step}
            className="flex-1 flex-row gap-1.5"
          >
            {QUESTIONS.map((id, index) => (
              <View
                key={id}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
              >
                <Animated.View
                  style={{
                    height: "100%",
                    width: index <= step ? "100%" : "0%",
                    transitionProperty: "width",
                    transitionDuration: ms(600),
                    transitionTimingFunction: LUCIAN_EASE,
                  }}
                >
                  <View className="flex-1 rounded-full bg-primary" />
                </Animated.View>
              </View>
            ))}
          </View>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          className="flex-1"
          contentContainerClassName={cn(
            "grow gap-4 px-5 pb-6 pt-2",
            !question && "justify-center",
          )}
        >
          {question && otherAnswers.length > 0 && (
            <AnswerChips answers={otherAnswers} onOpen={goTo} />
          )}
          <Animated.View
            key={step}
            style={{
              animationName: isGoingBack ? comeDown : comeUp,
              animationDuration: ms(550),
              animationTimingFunction: LUCIAN_EASE,
              animationFillMode: "both",
            }}
          >
            {question ? (
              <View className="gap-5">
                <View className="gap-1.5">
                  <Text className="text-xs font-extrabold tracking-wider text-primary">
                    {`${step + 1} / ${QUESTIONS.length}`}
                  </Text>
                  <Text
                    role="heading"
                    testID={`setup-${question}`}
                    className="text-2xl font-black leading-8"
                  >
                    {questionTexts[question].title}
                  </Text>
                  <Text className="text-sm leading-5 text-muted-foreground">
                    {questionTexts[question].body}
                  </Text>
                </View>
                {fields[question]}
              </View>
            ) : (
              <View className="items-center gap-5">
                <View className="items-center gap-1.5">
                  <Text
                    role="heading"
                    testID="setup-card"
                    className="text-center text-2xl font-black leading-8"
                  >
                    {t("setup.card.title")}
                  </Text>
                  <Text className="text-center text-sm leading-5 text-muted-foreground">
                    {t("setup.card.body")}
                  </Text>
                </View>
                <NameCard
                  person={{
                    name: user.name,
                    avatarUrl: user.avatarUrl,
                    look: drawing ? toFirstLook(drawing) : user.look,
                    level: level ?? user.jlptLevel,
                    city: user.city,
                  }}
                  width={Math.min(width - SCREEN_PADDING, MAX_CARD_WIDTH)}
                  isLive
                />
              </View>
            )}
          </Animated.View>
        </ScrollView>

        <View className="gap-2 px-5 pb-4 pt-2">
          {errorText.length > 0 && (
            <Text
              role="alert"
              className="text-center text-[13px] font-bold text-destructive"
            >
              {errorText}
            </Text>
          )}
          {question ? (
            <Button
              testID="setup-next"
              variant={isAnswered[question] ? "default" : "secondary"}
              onPress={() => goTo(step + 1)}
              className="h-14 sm:h-14"
            >
              <Text>
                {t(isAnswered[question] ? "setup.next" : "setup.skip")}
              </Text>
            </Button>
          ) : (
            <>
              <Button
                testID="setup-match"
                disabled={isSaving}
                onPress={() => void finish("/match")}
                className="h-14 sm:h-14"
              >
                {isSaving ? (
                  <ActivityIndicator size="small" />
                ) : (
                  <Icon as={Shuffle} size={20} strokeWidth={2.5} />
                )}
                <Text>{t("setup.card.match")}</Text>
              </Button>
              <Button
                testID="setup-enter"
                variant="ghost"
                disabled={isSaving}
                onPress={() => void finish("/")}
              >
                <Text>{t("setup.card.enter")}</Text>
              </Button>
            </>
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}
