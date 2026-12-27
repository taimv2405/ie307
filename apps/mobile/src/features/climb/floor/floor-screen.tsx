import {
  CLIMB_LANTERNS,
  CLIMB_RULES,
  type ChatPartner,
  type ClimbFloor,
  climbFloorSchema,
  type ClimbResponse,
  type ClimbWish,
  getFloorBefore,
  getFloorsAfter,
  type LanternCounts,
} from "@ie307/contracts";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ErrorState } from "@/components/error-state";
import { LearnerProfileModal } from "@/components/learner-profile-modal";
import { LoadingState } from "@/components/loading-state";
import { showErrorToast, showInfoToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  getFloorState,
  getKnownFloors,
  getNextStep,
  getOpenFloors,
  getStationProgress,
  isCleared as isFloorCleared,
} from "@/lib/climb/climb-steps";
import { useClimb, useGoToFloor, useWishes } from "@/lib/climb/use-climb";
import { useCardFonts } from "@/lib/name-card/use-card-fonts";

import { ProgressBar } from "../components/progress-bar";
import { useNextStep } from "../use-next-step";
import { BridgeCard } from "./bridge-card";
import { BridgeScene } from "./bridge-scene";
import { Finds } from "./finds/finds";
import { GateScene } from "./gate-scene";
import { LanternList } from "./lantern-list";
import { RewardList, useRewardName } from "./reward-list";
import { Ways } from "./ways";
import { WishComposer } from "../wishes/wish-composer";
import { WishRow } from "../wishes/wish-row";
import { WishSheet } from "../wishes/wish-sheet";

/** Only "/" would be the sign-in screen, which is closed by now. */
const MAP_ROUTE = "/(tabs)";

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace(MAP_ROUTE);
}

export function FloorScreen() {
  const { t } = useTranslation();
  const { floor } = useLocalSearchParams<{ floor: string }>();
  const parsed = climbFloorSchema.safeParse(floor);
  const climb = useClimb();
  const insets = useSafeAreaInsets();

  if (!parsed.success) return <Redirect href={MAP_ROUTE} />;
  if (climb.data) {
    // A link may not give away a floor that is still a secret.
    return getKnownFloors(climb.data).includes(parsed.data) ? (
      <Floor floor={parsed.data} climb={climb.data} />
    ) : (
      <Redirect href={MAP_ROUTE} />
    );
  }
  return (
    <View className="flex-1" style={{ paddingTop: insets.top }}>
      {climb.isError ? (
        <ErrorState
          title={t("climb.failed.title")}
          body={t("climb.failed.body")}
          retryLabel={t("climb.failed.retry")}
          onRetry={() => void climb.refetch()}
        />
      ) : (
        <LoadingState />
      )}
    </View>
  );
}

type FloorProps = { floor: ClimbFloor; climb: ClimbResponse };

function Floor({ floor, climb }: FloorProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const hasFont = useCardFonts();
  const go = useGoToFloor();
  const getRewardName = useRewardName();
  const [isPicking, setIsPicking] = useState(false);
  const next = useNextStep(climb, () => setIsPicking(true));

  const [openWish, setOpenWish] = useState<ClimbWish | null>(null);
  const [isWriting, setIsWriting] = useState(false);
  const [profile, setProfile] = useState<ChatPartner | null>(null);

  const rule = CLIMB_RULES[floor];
  const state = getFloorState(climb, floor);
  const visit = climb.floors.find((visited) => visited.floor === floor);
  const isVisited = visit !== undefined;
  const isHere = climb.floor === floor;
  const isCleared = state === "cleared";
  const step = getNextStep(climb);
  const isGateOpen = isHere && step.kind === "gate";
  const isBridgeNext =
    isHere &&
    floor === "river" &&
    step.kind === "lantern" &&
    step.lantern === "bond";
  const wishes = useWishes(floor === "river" && isVisited);

  // The server only counts for the floor the learner is climbing now.
  const counts: LanternCounts | null = isCleared
    ? rule.lanterns
    : isHere
      ? climb.lanterns
      : null;
  const lit = counts
    ? CLIMB_LANTERNS.filter((id) => counts[id] >= rule.lanterns[id])
    : [];
  const points = visit?.points ?? 0;
  const { station } = getStationProgress(floor, points);
  const before = getFloorBefore(floor);
  const isLast = getFloorsAfter(floor).length === 0;
  // At the end of one way the other one is still there.
  const after = isLast
    ? isCleared && isHere
      ? getOpenFloors(climb)
      : []
    : isCleared || isGateOpen
      ? getFloorsAfter(floor)
      : [];

  function moveTo(target: ClimbFloor) {
    const behind = getFloorBefore(target);
    const isFirstTime = behind !== null && !isFloorCleared(climb, behind);
    go.mutate(target, {
      onSuccess: () => {
        if (isFirstTime) {
          const names = CLIMB_RULES[behind].rewards.map(getRewardName);
          showInfoToast(
            t("climb.floor.reward.won", { names: names.join(", ") }),
          );
        }
        goBack();
      },
      onError: () => showErrorToast(t("climb.floor.moveFailed")),
    });
  }

  const status = t(`climb.state.${state}`, { station });
  const headline =
    isCleared && isLast
      ? t("climb.hint.end")
      : isHere
        ? next.hint
        : state === "visited"
          ? t("climb.floor.paused", {
              station,
              floor: t(`climb.floors.${climb.floor}`),
            })
          : isCleared
            ? t("climb.state.cleared")
            : state === "open"
              ? t("climb.floor.open")
              : t("climb.floor.locked", {
                  floor: t(`climb.floors.${before ?? "fuji"}`),
                });

  return (
    <View className="flex-1 bg-card">
      <ScrollView
        testID={`floor-${floor}`}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        {floor === "river" ? (
          <BridgeScene
            floor={floor}
            status={status}
            hasFont={hasFont}
            bridge={climb.bridge}
            onPick={isVisited ? () => setIsPicking(true) : undefined}
            onOpenPartner={() => setProfile(climb.bridge?.partner ?? null)}
          >
            <WishRow
              data={wishes.data}
              onOpen={setOpenWish}
              onWrite={() => setIsWriting(true)}
            />
          </BridgeScene>
        ) : (
          <GateScene
            floor={floor}
            status={status}
            hasFont={hasFont}
            lit={lit}
          />
        )}

        <View className="-mt-7 w-full max-w-xl gap-6 self-center rounded-t-[28px] bg-card px-5 pt-6">
          <View className="gap-2">
            <Text
              role="heading"
              testID="floor-headline"
              className="text-xl font-extrabold leading-7"
            >
              {headline}
            </Text>
            <Text className="text-[15px] font-semibold leading-[22px] text-muted-foreground">
              {t(`climb.about.${floor}`)}
            </Text>
          </View>

          {isVisited && !isCleared && (
            <View className="flex-row items-center gap-3">
              <ProgressBar
                part={Math.min(1, points / rule.points)}
                label={status}
              />
              <Text
                className="text-sm font-extrabold text-primary"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {t("climb.panel.progress", { points, max: rule.points })}
              </Text>
            </View>
          )}

          {isCleared && (floor === "river" || floor === "terminus") && (
            <Text className="text-base font-bold leading-6">
              {t(
                getOpenFloors(climb).length > 0
                  ? `climb.floor.end.${floor}`
                  : "climb.floor.end.both",
              )}
            </Text>
          )}

          {after.length > 0 && (
            <View className="gap-3">
              <View>
                <Text role="heading" className="text-lg font-extrabold">
                  {t("climb.floor.ways.title")}
                </Text>
                {after.length > 1 && (
                  <Text className="text-sm font-semibold leading-5 text-muted-foreground">
                    {t("climb.floor.ways.hint")}
                  </Text>
                )}
              </View>
              <Ways
                climb={climb}
                floors={after}
                goingTo={go.isPending ? go.variables : null}
                hasFont={hasFont}
                onGo={moveTo}
              />
            </View>
          )}

          {isHere && !isCleared && !isGateOpen && !isBridgeNext && (
            <Button
              testID="floor-next"
              size="lg"
              className="h-14 sm:h-14"
              onPress={next.onPress}
            >
              <Icon
                as={next.icon}
                size={20}
                className="text-primary-foreground"
              />
              <Text className="text-[17px] font-extrabold">{next.label}</Text>
            </Button>
          )}
          {floor === "river" && isVisited && (
            <BridgeCard
              bridge={climb.bridge}
              isNext={isBridgeNext}
              isPicking={isPicking}
              onPickingChange={setIsPicking}
            />
          )}
          {(state === "visited" || state === "open") && (
            <Button
              testID={state === "open" ? "floor-enter" : "floor-resume"}
              size="lg"
              className="h-14 sm:h-14"
              disabled={go.isPending}
              onPress={() => moveTo(floor)}
            >
              <Text className="text-[17px] font-extrabold">
                {t(
                  state === "open" ? "climb.floor.enter" : "climb.floor.resume",
                )}
              </Text>
            </Button>
          )}

          <View className="gap-2">
            <Text role="heading" className="text-lg font-extrabold">
              {t(
                isLast
                  ? "climb.floor.lanternsEnd"
                  : "climb.floor.lanternsTitle",
              )}
            </Text>
            <LanternList floor={floor} counts={counts} hasFont={hasFont} />
          </View>
          <RewardList floor={floor} isMine={isCleared} />
          <Finds floor={floor} station={station} />
        </View>
      </ScrollView>

      <View
        className="w-full max-w-xl flex-row items-center gap-3 self-center px-4"
        style={{
          position: "absolute",
          top: insets.top + 10,
          pointerEvents: "box-none",
        }}
      >
        <Pressable
          role="button"
          testID="floor-back"
          aria-label={t("climb.floor.back")}
          onPress={goBack}
          className="h-11 w-11 items-center justify-center rounded-full bg-white active:opacity-80"
          style={{ boxShadow: "0px 4px 12px rgba(10, 20, 45, 0.25)" }}
        >
          <Icon as={ArrowLeft} size={21} color="#172840" />
        </Pressable>
      </View>

      {isWriting && (
        <WishComposer
          current={wishes.data?.mine ?? null}
          onClose={() => setIsWriting(false)}
        />
      )}
      {openWish && (
        <WishSheet
          wish={openWish}
          isMine={openWish.id === wishes.data?.mine?.id}
          onClose={() => setOpenWish(null)}
          onRewrite={() => {
            setOpenWish(null);
            setIsWriting(true);
          }}
          onOpenAuthor={() => {
            setProfile(openWish.author);
            setOpenWish(null);
          }}
        />
      )}
      <LearnerProfileModal
        visible={profile !== null}
        userId={profile?.id ?? null}
        fallback={profile ?? undefined}
        onClose={() => setProfile(null)}
      />
    </View>
  );
}
