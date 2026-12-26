import {
  getRallyText,
  type RallyPuppet,
  type RallySentence,
} from "@ie307/contracts";
import { Volume2 } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { usePronunciation } from "@/hooks/use-pronunciation";

import { BoxBack, BoxFront, House } from "./puppet";
import { CURTAIN, INK, PAPER } from "./rally-art";
import { getSpots, getStageScale, type Size, type Spot } from "./stage-plan";
import { TheaterBack, TheaterFront } from "./theater";

export type StageSetup = {
  size: Size;
  scale: number;
  spots: Record<RallyPuppet, Spot>;
};

type StageFrameProps = {
  testID: string;
  sentence: RallySentence;
  minHeight: number;
  children: (setup: StageSetup) => ReactNode;
};

export function StageFrame({
  testID,
  sentence,
  minHeight,
  children,
}: StageFrameProps) {
  const { t } = useTranslation();
  const pronounce = usePronunciation();
  const [size, setSize] = useState<Size | null>(null);
  const setup = size && {
    size,
    scale: getStageScale(size),
    spots: getSpots(size),
  };

  return (
    <View
      style={{
        minHeight,
        borderColor: CURTAIN.dark,
        backgroundColor: CURTAIN.main,
      }}
      className="flex-1 overflow-hidden rounded-[26px] border-2"
    >
      <View
        testID={testID}
        className="flex-1"
        onLayout={({ nativeEvent: { layout } }) => {
          const width = Math.round(layout.width);
          const height = Math.round(layout.height);
          if (width !== size?.width || height !== size.height) {
            setSize({ width, height });
          }
        }}
      >
        {setup && (
          <>
            <TheaterBack {...setup.size} />
            <House spot={setup.spots.catOnRoof} scale={setup.scale} />
            <BoxBack spot={setup.spots.catInBox} />
            {children(setup)}
            <Pressable
              role="button"
              testID="rally-listen"
              aria-label={t("games.rally.listen")}
              hitSlop={6}
              onPress={() => void pronounce(getRallyText(sentence))}
              style={{ backgroundColor: PAPER, borderColor: INK }}
              className="absolute bottom-2 right-2 h-10 w-10 items-center justify-center rounded-full border-2 active:opacity-70"
            >
              <Icon as={Volume2} size={19} color={INK} />
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

export function StageFront({
  size,
  spots,
  curtainKey,
}: StageSetup & { curtainKey: string }) {
  return (
    <>
      <BoxFront spot={spots.catInBox} />
      <TheaterFront {...size} playKey={curtainKey} />
    </>
  );
}
