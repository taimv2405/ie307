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
  isGlowing: boolean;
  isCompact: boolean;
  onPress: () => void;
};

export function LockWord({
  testID,
  column: { word, syllables, blockedIds, opened },
  reward,
  myUserId,
  partnerName,
  canRead,
  isGlowing,
  isCompact,
  onPress,
}: LockWordProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const colors = useStonesColors();
  const isBlockedForMe = blockedIds.includes(myUserId);
  const isLit = opened !== null;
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
            borderColor: isLit || isGlowing ? colors.glow : colors.lockEdge,
          }}
        >
          <Text
            allowFontScaling={false}
            className="font-black"
            style={{
              color: textColor,
              letterSpacing: 2,
              fontSize: isCompact ? 20 : 27,
              lineHeight: isCompact ? 27 : 38,
            }}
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
          {!isCompact && (
            <View
              className="flex-row items-center justify-center gap-1"
              style={{ minHeight: isLit ? 20 : 38 }}
            >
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
                  className="px-3 py-0.5"
                  style={{
                    borderRadius: 14,
                    backgroundColor: isGlowing ? colors.glow : colors.lockEdge,
                  }}
                >
                  <Text
                    maxFontSizeMultiplier={1.1}
                    className="text-[15px] font-black leading-[21px]"
                    style={{
                      color: isGlowing ? colors.onGlow : colors.lockSoft,
                    }}
                  >
                    +{reward}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>
      </Animated.View>
    </Pressable>
  );
}
