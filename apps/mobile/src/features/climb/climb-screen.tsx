import type { ChatPartner, ClimbFloor } from "@ie307/contracts";
import { router } from "expo-router";
import { useIsFocused } from "expo-router/react-navigation";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/error-state";
import { LearnerProfileModal } from "@/components/learner-profile-modal";
import { LoadingState } from "@/components/loading-state";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";
import { useClimb } from "@/lib/climb/use-climb";

import { ClimbPanel } from "./components/climb-panel";
import { FloorPicker } from "./components/floor-picker";
import { ClimbMap } from "./map/climb-map";
import { DARK_INK, type Ink } from "./map/sky";

function openFloor(floor: ClimbFloor) {
  router.push({ pathname: "/climb/[floor]", params: { floor } });
}

/** The map of the climb, and what the learner can do to get further. */
export function ClimbScreen() {
  const { t } = useTranslation();
  const user = useAuthUser();
  const climb = useClimb();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const [profile, setProfile] = useState<ChatPartner | "me" | null>(null);
  const [isPickingFloor, setIsPickingFloor] = useState(false);
  const [rowHeight, setRowHeight] = useState(0);
  const [ink, setInk] = useState<Ink>("dark");
  const shown = profile === "me" ? null : profile;
  const myId = user ? Number(user.id) : null;
  const hasMap = climb.data !== undefined;

  return (
    <ScreenContainer edges={["left", "right"]}>
      {/* The other tabs stay mounted, and only one of them can decide this. */}
      {hasMap && isFocused && <StatusBar style={ink} />}
      <View
        style={[
          { paddingTop: insets.top, pointerEvents: "box-none" },
          // Over the map, so that the sky goes on behind it.
          hasMap && {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 1,
          },
        ]}
      >
        <View
          onLayout={(event) => setRowHeight(event.nativeEvent.layout.height)}
          className="w-full max-w-xl flex-row items-center gap-3 self-center px-4 py-2.5"
          style={{ pointerEvents: "box-none" }}
        >
          <View className="flex-1" style={{ pointerEvents: "none" }}>
            <Text
              role="heading"
              className="text-2xl font-extrabold"
              style={
                hasMap && { color: ink === "light" ? "#ffffff" : DARK_INK }
              }
            >
              {t("climb.title")}
            </Text>
          </View>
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
        {hasMap && climb.isError && (
          <View className="w-full max-w-xl flex-row self-center px-4">
            <View className="shrink flex-row items-center gap-1 rounded-full border-2 border-outline bg-card pl-3.5">
              <Text
                role="alert"
                testID="climb-saved"
                className="shrink py-1.5 text-[13px] font-bold"
              >
                {t("climb.saved")}
              </Text>
              <Button
                variant="ghost"
                size="sm"
                testID="climb-saved-retry"
                hitSlop={8}
                className="h-9 rounded-full"
                disabled={climb.isFetching}
                onPress={() => void climb.refetch()}
              >
                <Text className="text-[13px] font-extrabold text-primary">
                  {t("climb.failed.retry")}
                </Text>
              </Button>
            </View>
          </View>
        )}
      </View>

      {climb.data ? (
        <>
          <ClimbMap
            climb={climb.data}
            topInset={rowHeight && insets.top + rowHeight}
            onInkChange={setInk}
            onOpenFloor={openFloor}
            onOpenClimber={({ partner }) => setProfile(partner)}
            onOpenMe={() => setProfile("me")}
            onPickFloor={() => setIsPickingFloor(true)}
          />
          <ClimbPanel climb={climb.data} onOpenFloor={openFloor} />
          {isPickingFloor && (
            <FloorPicker
              climb={climb.data}
              onClose={() => setIsPickingFloor(false)}
            />
          )}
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
