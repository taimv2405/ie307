import {
  CLIMB_RULES,
  type ClimbFloor,
  type ClimbReward,
} from "@ie307/contracts";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { AvatarFrame } from "@/components/look/avatar-frame";
import type { LookTab } from "@/components/look/look-tab";
import { PaperArt } from "@/components/name-card/paper-art";
import { SeasonScene } from "@/components/season/season-scene";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";
import { cn } from "@/lib/utils";

const WIDTH = 72;
const HEIGHT = 48;
const AVATAR_SIZE = 34;

const TABS: Record<ClimbReward["kind"], LookTab> = {
  paper: "card",
  pattern: "card",
  frame: "frame",
  season: "season",
};

/** By how long a floor takes; see `CLIMB_RULES`. */
const RARITIES = [
  {
    id: "legendary",
    from: 600,
    box: "bg-warm",
    text: "text-card",
  },
  {
    id: "epic",
    from: 480,
    box: "bg-primary",
    text: "text-primary-foreground",
  },
  {
    id: "rare",
    from: 400,
    box: "bg-primary-container",
    text: "text-primary-container-foreground",
  },
  { id: "common", from: 0, box: "bg-card", text: "text-muted-foreground" },
] as const;

export function useRewardName() {
  const { t } = useTranslation();
  return (reward: ClimbReward): string => {
    switch (reward.kind) {
      case "paper":
        return t(`nameCard.papers.${reward.id}`);
      case "pattern":
        return t(`nameCard.patterns.${reward.id}`);
      case "frame":
        return t(`look.frames.${reward.id}`);
      case "season":
        return t(`season.names.${reward.id}`);
    }
  };
}

type RewardListProps = {
  floor: ClimbFloor;
  isMine: boolean;
};

/** What this floor adds to the learner's profile. */
export function RewardList({ floor, isMine }: RewardListProps) {
  const { t } = useTranslation();
  const getName = useRewardName();
  const { points, rewards } = CLIMB_RULES[floor];
  const rarity = RARITIES.find(({ from }) => points >= from)!;

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between gap-3">
        <Text role="heading" className="flex-1 text-lg font-extrabold">
          {t(isMine ? "climb.floor.reward.mine" : "climb.floor.reward.title")}
        </Text>
        {rarity.id !== "common" && (
          <View className={cn("rounded-full px-3 py-1", rarity.box)}>
            <Text className={cn("text-[13px] font-extrabold", rarity.text)}>
              {t(`climb.floor.reward.rarity.${rarity.id}`)}
            </Text>
          </View>
        )}
      </View>
      <View className="rounded-3xl bg-muted px-3.5">
        {rewards.map((reward, index) => (
          <View
            key={reward.kind}
            testID={`reward-${reward.kind}`}
            className={cn(
              "flex-row items-center gap-3.5 py-3",
              index > 0 && "border-t border-border",
            )}
          >
            <RewardPreview floor={floor} reward={reward} />
            <View className="min-w-0 flex-1">
              <Text className="text-base font-extrabold leading-5">
                {getName(reward)}
              </Text>
              <Text className="text-[13px] font-semibold leading-[18px] text-muted-foreground">
                {t(`climb.floor.reward.kinds.${reward.kind}`)}
              </Text>
            </View>
            {isMine && (
              <Button
                variant="outline"
                size="sm"
                onPress={() =>
                  router.push({
                    pathname: "/look",
                    params: { tab: TABS[reward.kind] },
                  })
                }
              >
                <Text className="text-sm">{t("climb.floor.reward.use")}</Text>
              </Button>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

type RewardPreviewProps = { floor: ClimbFloor; reward: ClimbReward };

function RewardPreview({ floor, reward }: RewardPreviewProps) {
  const user = useAuthUser();
  if (reward.kind === "frame") {
    return (
      <View
        aria-hidden
        className="items-center justify-center"
        style={{ width: WIDTH, height: HEIGHT + 8 }}
      >
        <View>
          <UserAvatar
            name={user?.name ?? ""}
            avatarUrl={user?.avatarUrl ?? null}
            look={user?.look ? { ...user.look, frame: null } : null}
            size={AVATAR_SIZE}
          />
          <AvatarFrame frame={reward.id} avatarSize={AVATAR_SIZE} animated />
        </View>
      </View>
    );
  }
  // A pattern looks best on the paper that comes with it.
  const paper = CLIMB_RULES[floor].rewards.find(({ kind }) => kind === "paper");
  return (
    <View
      aria-hidden
      className="overflow-hidden rounded-xl"
      style={{ width: WIDTH, height: HEIGHT }}
    >
      {reward.kind === "season" ? (
        <SeasonScene season={reward.id} isPreview />
      ) : (
        <PaperArt
          paper={paper?.kind === "paper" ? paper.id : "ai"}
          pattern={reward.kind === "pattern" ? reward.id : null}
          cover={null}
          width={WIDTH}
          height={HEIGHT}
          scale={0.5}
        />
      )}
    </View>
  );
}
