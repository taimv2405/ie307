import { CLIMB_STATIONS } from "@ie307/contracts";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";
import Svg, { Rect } from "react-native-svg";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { ListenButton } from "../word-list";
import { FindsTitle } from "./finds-title";
import { LOST_HOOK } from "./lost-hook";
import { PANEL_BOX, SCROLL_PANELS } from "./scroll-panels";

const WIDTH = 96;
const HEIGHT = 112;
const PAPER = "#fff6e2";

/** The tale of the dragon's floor, painted on a roll of paper. */
export function PictureScroll({ station }: { station: number }) {
  const { t, i18n } = useTranslation();
  const pronounce = usePronunciation();
  const isVi = toAppLanguage(i18n.resolvedLanguage) === "vi";
  const roll = useRef<ScrollViewInstance>(null);
  const [picked, setPicked] = useState<number | null>(null);
  // Until one is picked, the last one that has been unrolled.
  const shown = picked ?? station - 1;
  const line = LOST_HOOK[shown];

  /** With the picture before it still in sight. */
  function rollTo(index: number, animated: boolean) {
    roll.current?.scrollTo({ x: Math.max(0, index - 1) * WIDTH, animated });
  }

  function show(index: number) {
    setPicked(index);
    rollTo(index, true);
  }

  return (
    <View className="gap-3">
      <FindsTitle
        title={t("climb.tale.title.dragon")}
        hint={t("climb.tale.opened", { found: station, all: CLIMB_STATIONS })}
      />
      <ScrollView
        ref={roll}
        horizontal
        showsHorizontalScrollIndicator={false}
        onContentSizeChange={() => rollTo(shown, false)}
        className="-mx-5"
        contentContainerClassName="items-center px-5"
      >
        <Roller />
        <View
          className="flex-row"
          style={{
            backgroundColor: PAPER,
            borderColor: "#cf3b28",
            borderTopWidth: 5,
            borderBottomWidth: 5,
          }}
        >
          {SCROLL_PANELS.slice(0, station).map((Panel, index) => (
            <Pressable
              key={index}
              role="button"
              testID={`scroll-${index + 1}`}
              aria-label={`${t("climb.tale.line", { line: index + 1, all: CLIMB_STATIONS })}. ${LOST_HOOK[index].text}`}
              aria-selected={index === shown}
              onPress={() => show(index)}
              className={cn(
                index !== shown && "opacity-55",
                Platform.select({
                  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                }),
              )}
              style={{
                width: WIDTH,
                height: HEIGHT,
                borderRightWidth: 1,
                borderColor: "#d9c39a",
              }}
            >
              <Svg
                width="100%"
                height="100%"
                viewBox={`0 0 ${PANEL_BOX.width} ${PANEL_BOX.height}`}
                preserveAspectRatio="xMidYMid slice"
              >
                <Rect {...PANEL_BOX} fill={PAPER} />
                <Panel />
              </Svg>
            </Pressable>
          ))}
          {station < CLIMB_STATIONS && (
            <View
              className="items-center justify-center gap-1.5"
              style={{ width: WIDTH, height: HEIGHT }}
            >
              <Icon as={Lock} size={18} color="#8c5a3b" />
              <Text className="text-[13px] font-extrabold text-[#6e432a]">
                {t("climb.panel.station", { station: station + 1 })}
              </Text>
            </View>
          )}
        </View>
        <Roller />
      </ScrollView>
      {line ? (
        <View className="gap-3 rounded-3xl border-2 border-outline px-4 py-3.5">
          <View className="flex-row items-start gap-3">
            <View testID="scroll-line" className="min-w-0 flex-1">
              <Text className="text-[17px] font-bold leading-7">
                {line.text}
              </Text>
              <Text className="mt-0.5 text-[13px] leading-5 text-muted-foreground">
                {line.reading}
              </Text>
              <Text className="mt-1 text-sm font-bold leading-5">
                {isVi ? line.vi : line.en}
              </Text>
            </View>
            <ListenButton
              label={t("climb.words.listen", { text: line.text })}
              onPress={() => void pronounce(line.text)}
            />
          </View>
          <View className="flex-row items-center justify-between">
            <TurnButton
              label={t("climb.tale.previous")}
              icon={ChevronLeft}
              isDisabled={shown === 0}
              onPress={() => show(shown - 1)}
            />
            <Text
              className="text-sm font-extrabold text-muted-foreground"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {t("climb.tale.line", { line: shown + 1, all: CLIMB_STATIONS })}
            </Text>
            <TurnButton
              label={t("climb.tale.next")}
              icon={ChevronRight}
              isDisabled={shown >= station - 1}
              onPress={() => show(shown + 1)}
            />
          </View>
        </View>
      ) : (
        <Text className="text-sm font-semibold leading-5 text-muted-foreground">
          {t("climb.tale.first")}
        </Text>
      )}
    </View>
  );
}

function Roller() {
  return (
    <View
      style={{
        width: 16,
        height: HEIGHT + 26,
        borderRadius: 8,
        borderWidth: 3,
        borderColor: "#6e432a",
        backgroundColor: "#8c5a3b",
      }}
    />
  );
}

type TurnButtonProps = {
  label: string;
  icon: typeof ChevronLeft;
  isDisabled: boolean;
  onPress: () => void;
};

function TurnButton({ label, icon, isDisabled, onPress }: TurnButtonProps) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-disabled={isDisabled}
      disabled={isDisabled}
      onPress={onPress}
      className={cn(
        "h-11 w-11 items-center justify-center rounded-full border-2 border-outline bg-card active:bg-muted",
        isDisabled && "opacity-40",
        Platform.select({
          web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
    >
      <Icon as={icon} size={20} className="text-primary" />
    </Pressable>
  );
}
