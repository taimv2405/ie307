import {
  BRIDGE_SPANS,
  type ChatPartner,
  type ClimbBridge,
} from "@ie307/contracts";
import { router } from "expo-router";
import { Swords, UserPlus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useBuildBridge } from "@/lib/climb/use-climb";
import { useFriends, useOpenFriendChat } from "@/lib/social/use-friends";

import { BottomSheet } from "../components/bottom-sheet";

type BridgeCardProps = {
  bridge: ClimbBridge | null;
  /** The learner has nothing else to do first. */
  isNext: boolean;
  isPicking: boolean;
  onPickingChange: (isPicking: boolean) => void;
};

/** Who builds from the other shore, and how to add a span. */
export function BridgeCard({
  bridge,
  isNext,
  isPicking,
  onPickingChange,
}: BridgeCardProps) {
  const { t } = useTranslation();
  const openChat = useOpenFriendChat();
  const left = bridge ? BRIDGE_SPANS - bridge.mine - bridge.theirs : null;

  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text role="heading" className="text-lg font-extrabold leading-6">
          {left === null
            ? t("climb.bridge.pick")
            : left > 0
              ? t("climb.bridge.left", { count: left })
              : t("climb.bridge.done")}
        </Text>
        {left !== 0 && (
          <Text className="text-[14.5px] font-semibold leading-[21px] text-muted-foreground">
            {t("climb.bridge.how")}
          </Text>
        )}
      </View>
      {bridge ? (
        <View className="flex-row gap-2.5">
          <Button
            testID="bridge-play"
            variant={isNext ? "default" : "secondary"}
            size="lg"
            className="h-14 shrink grow sm:h-14"
            disabled={openChat.isPending}
            onPress={() =>
              openChat.mutate(bridge.partner.id, {
                onSuccess: ({ id: roomId }) =>
                  router.push({
                    pathname: "/chat/[roomId]",
                    params: { roomId },
                  }),
              })
            }
          >
            <Icon
              as={Swords}
              size={19}
              className={isNext ? "text-primary-foreground" : undefined}
            />
            <Text numberOfLines={1} className="shrink text-base font-extrabold">
              {t("climb.bridge.play", {
                name: bridge.partner.name.split(" (")[0],
              })}
            </Text>
          </Button>
          {left !== 0 && (
            <Button
              testID="bridge-change"
              variant="outline"
              size="lg"
              className="h-14 px-4 sm:h-14"
              onPress={() => onPickingChange(true)}
            >
              <Text>{t("climb.bridge.change")}</Text>
            </Button>
          )}
        </View>
      ) : (
        <Button
          testID="bridge-pick"
          variant={isNext ? "default" : "secondary"}
          size="lg"
          className="h-14 sm:h-14"
          onPress={() => onPickingChange(true)}
        >
          <Icon
            as={UserPlus}
            size={19}
            className={isNext ? "text-primary-foreground" : undefined}
          />
          <Text className="text-base font-extrabold">
            {t("climb.bridge.pick")}
          </Text>
        </Button>
      )}
      {openChat.isError && (
        <Text role="alert" className="text-sm font-bold text-destructive">
          {t("climb.bridge.failed")}
        </Text>
      )}
      {isPicking && (
        <PartnerSheet
          current={bridge?.partner ?? null}
          onClose={() => onPickingChange(false)}
        />
      )}
    </View>
  );
}

type PartnerSheetProps = { current: ChatPartner | null; onClose: () => void };

function PartnerSheet({ current, onClose }: PartnerSheetProps) {
  const { t } = useTranslation();
  const { data, isPending } = useFriends();
  const build = useBuildBridge();
  const [pickedId, setPickedId] = useState<number | null>(null);
  const friends = (data?.friends ?? []).filter(({ id }) => id !== current?.id);

  function pick(id: number) {
    setPickedId(id);
    build.mutate(id, { onSuccess: onClose });
  }

  return (
    <BottomSheet
      title={t("climb.bridge.pick")}
      closeLabel={t("climb.bridge.close")}
      onClose={onClose}
    >
      <Text className="text-sm font-semibold leading-5 text-muted-foreground">
        {t(current ? "climb.bridge.changeHint" : "climb.bridge.pickHint")}
      </Text>
      {build.isError && (
        <Text role="alert" className="text-sm font-bold text-destructive">
          {t("climb.bridge.failed")}
        </Text>
      )}
      {isPending ? (
        <ActivityIndicator />
      ) : friends.length === 0 ? (
        <>
          <Text className="text-base font-bold leading-6">
            {t("climb.bridge.noFriends")}
          </Text>
          <Button
            onPress={() => {
              onClose();
              router.navigate("/match");
            }}
          >
            <Text>{t("climb.bridge.find")}</Text>
          </Button>
        </>
      ) : (
        <View>
          {friends.map((friend) => (
            <Pressable
              key={friend.id}
              role="button"
              testID={`bridge-friend-${friend.id}`}
              disabled={build.isPending}
              onPress={() => pick(friend.id)}
              className="min-h-16 flex-row items-center gap-4 rounded-2xl px-2 active:bg-muted"
            >
              <UserAvatar
                name={friend.name}
                avatarUrl={friend.avatarUrl}
                look={friend.look}
                size={42}
              />
              <Text
                numberOfLines={1}
                className="min-w-0 flex-1 text-base font-extrabold"
              >
                {friend.name}
              </Text>
              {build.isPending && pickedId === friend.id && (
                <ActivityIndicator size="small" />
              )}
            </Pressable>
          ))}
        </View>
      )}
    </BottomSheet>
  );
}
