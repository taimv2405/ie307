import { CLIMB_RULES, type ClimbFloor } from "@ie307/contracts";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { PaperArt } from "@/components/name-card/paper-art";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

const WIDTH = 72;
const HEIGHT = 46;

type RewardRowProps = {
  floor: ClimbFloor;
  isMine: boolean;
};

/** What this floor adds to the learner's name card. */
export function RewardRow({ floor, isMine }: RewardRowProps) {
  const { t } = useTranslation();
  const { reward } = CLIMB_RULES[floor];
  const text =
    reward.kind === "paper"
      ? t(isMine ? "climb.floor.reward.hasPaper" : "climb.floor.reward.paper", {
          name: t(`nameCard.papers.${reward.id}`),
        })
      : t(
          isMine
            ? "climb.floor.reward.hasPattern"
            : "climb.floor.reward.pattern",
          { name: t(`nameCard.patterns.${reward.id}`) },
        );

  return (
    <View className="flex-row items-center gap-3.5 rounded-2xl bg-muted p-3">
      <View
        className="overflow-hidden rounded-xl"
        style={{ width: WIDTH, height: HEIGHT }}
      >
        <PaperArt
          paper={reward.kind === "paper" ? reward.id : "ai"}
          pattern={reward.kind === "pattern" ? reward.id : null}
          cover={null}
          width={WIDTH}
          height={HEIGHT}
          scale={0.5}
        />
      </View>
      <Text className="flex-1 text-sm font-bold leading-5">{text}</Text>
      {isMine && (
        <Button
          variant="outline"
          size="sm"
          onPress={() =>
            router.push({ pathname: "/look", params: { tab: "card" } })
          }
        >
          <Text className="text-sm">{t("climb.floor.reward.use")}</Text>
        </Button>
      )}
    </View>
  );
}
