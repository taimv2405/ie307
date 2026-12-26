import type { ChatPartner, ClimbFloor } from "@ie307/contracts";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { ErrorState } from "@/components/error-state";
import { LearnerProfileModal } from "@/components/learner-profile-modal";
import { LoadingState } from "@/components/loading-state";
import { ScreenContainer } from "@/components/screen-container";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";
import { useClimb } from "@/lib/climb/use-climb";

import { ClimbPanel } from "./components/climb-panel";
import { ClimbMap } from "./map/climb-map";

function openFloor(floor: ClimbFloor) {
  router.push({ pathname: "/climb/[floor]", params: { floor } });
}

/** The map of the climb, and what the learner can do to get further. */
export function ClimbScreen() {
  const { t } = useTranslation();
  const user = useAuthUser();
  const climb = useClimb();
  const [profile, setProfile] = useState<ChatPartner | "me" | null>(null);
  const shown = profile === "me" ? null : profile;
  const myId = user ? Number(user.id) : null;

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <View className="w-full max-w-xl flex-row items-center gap-3 self-center px-4 py-2.5">
        <Text role="heading" className="flex-1 text-2xl font-extrabold">
          {t("climb.title")}
        </Text>
        {climb.data && (
          <View className="rounded-full border-2 border-outline bg-card px-3 py-1">
            <Text
              testID="climb-total"
              className="text-sm font-extrabold"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {t("climb.total", { count: climb.data.total })}
            </Text>
          </View>
        )}
        <Pressable
          role="button"
          testID="today-avatar"
          aria-label={t("today.openProfile")}
          className="mx-1 active:opacity-80"
          onPress={() => setProfile("me")}
        >
          <UserAvatar
            name={user?.name ?? ""}
            avatarUrl={user?.avatarUrl ?? null}
            look={user?.look ?? null}
            size={40}
          />
        </Pressable>
      </View>

      {climb.data ? (
        <>
          <ClimbMap
            climb={climb.data}
            onOpenFloor={openFloor}
            onOpenClimber={({ partner }) => setProfile(partner)}
            onOpenMe={() => setProfile("me")}
          />
          <ClimbPanel climb={climb.data} onOpenFloor={openFloor} />
        </>
      ) : climb.isError ? (
        <ErrorState
          title={t("climb.failed.title")}
          body={t("climb.failed.body")}
          retryLabel={t("climb.failed.retry")}
          onRetry={() => void climb.refetch()}
        />
      ) : (
        <LoadingState />
      )}

      <LearnerProfileModal
        visible={profile !== null}
        userId={profile === "me" ? myId : (shown?.id ?? null)}
        fallback={shown ?? undefined}
        onClose={() => setProfile(null)}
      />
    </ScreenContainer>
  );
}
