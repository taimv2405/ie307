import type { MaryCallRecord, MaryState } from "@ie307/contracts";
import { Check, X } from "lucide-react-native";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Animated from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { playEffect } from "@/lib/mary/mary-sounds";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { NightButton } from "./night-button";
import { PlaceWord } from "./place-word";

const slam = {
  "0%": { opacity: 0, transform: [{ scale: 1.5 }] },
  "100%": { opacity: 1, transform: [{ scale: 1 }] },
};

type RevealPanelProps = {
  game: MaryState;
  record: MaryCallRecord;
  partnerName: string;
  isBusy: boolean;
  onContinue: (() => void) | null;
};

function getOutcome({ isRight, look, answerId }: MaryCallRecord) {
  if (isRight) return "right";
  if (look === "saved") return "saved";
  if (look === "failed") return "caught";
  return answerId === null ? "late" : "wrong";
}

export function RevealPanel({
  game,
  record,
  partnerName,
  isBusy,
  onContinue,
}: RevealPanelProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const { me, partner } = game;
  const isCaught = me.isCaught && record.look === null;
  const outcome = isCaught ? "caught" : getOutcome(record);
  const theirs = partner.calls.find(({ round }) => round === record.round);
  const { isRight } = record;
  const isSafe = isRight || outcome === "saved";

  useEffect(() => playEffect(isRight ? "slam" : "steps"), [isRight]);

  return (
    <View testID="mary-reveal" className="gap-3">
      <Animated.View
        style={{
          animationName: slam,
          animationDuration: ms(420),
          animationTimingFunction: LUCIAN_SPRING,
          animationFillMode: "both",
        }}
      >
        <View className="flex-row items-center gap-3">
          <View
            className={cn(
              "h-12 w-12 items-center justify-center rounded-full",
              isSafe ? "bg-success" : "bg-primary",
            )}
          >
            <Icon
              as={isSafe ? Check : X}
              size={26}
              strokeWidth={3}
              className={isSafe ? "text-background" : "text-primary-foreground"}
            />
          </View>
          <View className="min-w-0 flex-1">
            <Text
              role="heading"
              testID={`mary-outcome-${outcome}`}
              accessibilityLiveRegion="polite"
              className="text-lg font-black leading-6"
            >
              {t(`mary.reveal.${outcome}.${me.haunting}`)}
            </Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              {t("mary.reveal.sheWasAt")}
            </Text>
          </View>
        </View>
      </Animated.View>

      <View className="rounded-3xl bg-white/10 px-4 py-3">
        <PlaceWord placeId={record.placeId} />
      </View>

      <Text
        testID="mary-theirs"
        className="text-center text-[13px] leading-[18px] text-muted-foreground"
      >
        {theirs
          ? t(
              theirs.look === "called" || theirs.look === "searching"
                ? "mary.reveal.theyLook"
                : theirs.isRight
                  ? "mary.reveal.theyRight"
                  : "mary.reveal.theyWrong",
              { name: partnerName },
            )
          : t("mary.reveal.theyListen", { name: partnerName })}
      </Text>

      {onContinue && (
        <NightButton
          testID="mary-continue"
          label={t("mary.reveal.continue")}
          isBusy={isBusy}
          onPress={onContinue}
        />
      )}
    </View>
  );
}
