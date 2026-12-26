import type { BlockedLearner } from "@ie307/contracts";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useBlockedLearners, useUnblockLearner } from "@/lib/safety/use-blocks";

export function BlockedSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { data, isError, refetch } = useBlockedLearners();

  return (
    <BottomSheet
      title={t("safety.list.title")}
      closeLabel={t("safety.list.close")}
      onClose={onClose}
    >
      {data ? (
        data.blocked.length > 0 ? (
          <>
            <Text className="text-sm text-muted-foreground">
              {t("safety.list.note")}
            </Text>
            <View className="gap-1">
              {data.blocked.map((learner) => (
                <BlockedRow key={learner.id} learner={learner} />
              ))}
            </View>
          </>
        ) : (
          <View className="items-center gap-1 py-6">
            <Text className="text-center font-extrabold">
              {t("safety.list.empty")}
            </Text>
            <Text className="text-center text-sm text-muted-foreground">
              {t("safety.list.emptyBody")}
            </Text>
          </View>
        )
      ) : isError ? (
        <View className="items-center gap-3 py-6">
          <Text role="alert" className="text-center font-bold">
            {t("safety.list.failed")}
          </Text>
          <Button variant="secondary" onPress={() => void refetch()}>
            <Text>{t("safety.list.retry")}</Text>
          </Button>
        </View>
      ) : (
        <View className="py-10">
          <ActivityIndicator />
        </View>
      )}
    </BottomSheet>
  );
}

function BlockedRow({ learner }: { learner: BlockedLearner }) {
  const { t } = useTranslation();
  const { id, name, avatarUrl, look } = learner;
  const unblock = useUnblockLearner();

  return (
    <View className="py-2">
      <View className="flex-row items-center gap-3">
        <UserAvatar name={name} avatarUrl={avatarUrl} look={look} size={44} />
        <Text numberOfLines={1} className="min-w-0 flex-1 font-extrabold">
          {name}
        </Text>
        <Button
          testID={`unblock-${id}`}
          variant="secondary"
          size="sm"
          aria-label={t("safety.list.unblockName", { name })}
          disabled={unblock.isPending}
          onPress={() => unblock.mutate(id)}
        >
          <Text>{t("safety.list.unblock")}</Text>
        </Button>
      </View>
      {unblock.isError && (
        <Text role="alert" className="mt-1 text-xs font-bold text-destructive">
          {t("safety.list.unblockFailed")}
        </Text>
      )}
    </View>
  );
}
