import type { StonesColumn } from "@ie307/contracts";
import { Hourglass, LockOpen } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import { useStonesColors } from "./stones-colors";

const lightUp = {
  "0%": { opacity: 0, transform: [{ scale: 0.86 }] },
  "55%": { opacity: 1, transform: [{ scale: 1.06 }] },
  "100%": { opacity: 1, transform: [{ scale: 1 }] },
};

type LockWordProps = {
  testID: string;
  column: StonesColumn;
  reward: number;
  myUserId: number;
  partnerName: string;
  canRead: boolean;
  isPicked: boolean;
  onPress: () => void;
};

export function LockWord({
  testID,
  column: { word, syllables, blockedIds, opened },
  reward,
  myUserId,
  partnerName,
  canRead,
  isPicked,
  onPress,
}: LockWordProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const colors = useStonesColors();
  const isBlockedForMe = blockedIds.includes(myUserId);
  const isLit = opened !== null;
  const isActive = canRead || isPicked;
  const textColor = isLit ? colors.onGlow : colors.lockText;
  const softColor = isLit ? colors.onGlow : colors.lockSoft;

  const status = opened
    ? opened.byId === null
      ? t("games.stones.lock.openedNobody")
      : opened.byId === myUserId
        ? t("games.stones.lock.openedYou")
        : t("games.stones.lock.openedThem", { name: partnerName })
    : isBlockedForMe
      ? t("games.stones.lock.blockedYou")
      : blockedIds.length > 0
        ? t("games.stones.lock.blockedThem", { name: partnerName })
        : null;

  return (
    <Pressable
      role="button"
      testID={testID}
      aria-label={
        opened
          ? t("games.stones.lock.explain", { word })
          : t("games.stones.lock.read", {
              word,
              syllables: syllables.join(" "),
              points: reward,
            })
      }
      disabled={!isLit && !canRead}
      onPress={onPress}
      className="active:opacity-85"
    >
      <Animated.View
        key={isLit ? "lit" : "shut"}
        style={
          isLit && {
            animationName: lightUp,
            animationDuration: ms(700),
            animationTimingFunction: LUCIAN_SPRING,
            animationFillMode: "both",
          }
        }
      >
        <View
          className="items-center rounded-2xl border-2 border-b-[5px] px-1 pb-1.5 pt-1"
          style={{
            backgroundColor: isLit ? colors.glow : colors.lock,
            borderColor: isLit || isActive ? colors.glow : colors.lockEdge,
          }}
        >
          <Text
            allowFontScaling={false}
            className="text-[27px] font-black leading-[38px]"
            style={{ color: textColor, letterSpacing: 2 }}
          >
            {word}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.15}
            className="text-[11.5px] font-extrabold uppercase leading-[16px]"
            style={{ color: softColor }}
          >
            {syllables.join(" ")}
          </Text>
          {opened && (
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.1}
              className="text-[13px] font-black leading-[18px]"
              style={{ color: colors.onGlow }}
            >
              {opened.readings.join("")}
            </Text>
          )}
          <View className="mt-0.5 min-h-[20px] flex-row items-center gap-1">
            {status ? (
              <>
                <Icon
                  as={isLit ? LockOpen : Hourglass}
                  size={11}
                  color={softColor}
                />
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.1}
                  className="shrink text-[11px] font-bold leading-[15px]"
                  style={{ color: softColor }}
                >
                  {status}
                </Text>
              </>
            ) : (
              <View
                className="rounded-full px-2"
                style={{
                  backgroundColor: isActive ? colors.glow : "transparent",
                }}
              >
                <Text
                  maxFontSizeMultiplier={1.1}
                  className="text-[12.5px] font-black leading-[19px]"
                  style={{ color: isActive ? colors.onGlow : colors.lockSoft }}
                >
                  +{reward}
                </Text>
              </View>
            )}
          </View>
        </View>
      </Animated.View>
    </Pressable>
  );
}
