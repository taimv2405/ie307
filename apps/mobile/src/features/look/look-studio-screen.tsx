import type { ProfileLook } from "@ie307/contracts";
import { router, useLocalSearchParams } from "expo-router";
import { X } from "lucide-react-native";
import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  useWindowDimensions,
  View,
} from "react-native";
import { toast } from "sonner-native";

import { LOOK_TABS } from "@/components/look/look-tab";
import { NameCard } from "@/components/name-card/name-card";
import { ScreenContainer } from "@/components/screen-container";
import { SeasonScene } from "@/components/season/season-scene";
import { SegmentedControl } from "@/components/segmented-control";
import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { type AuthUser, useAuthUser } from "@/lib/auth";
import { useSaveProfile } from "@/lib/auth/use-save-profile";
import { logger } from "@/lib/logger";
import { getShownSeason } from "@/lib/look/season";
import { makeDrawing } from "@/lib/look/style-parts";
import { getNameCard, getPaper } from "@/lib/name-card/resolve-card";
import { useStampBook } from "@/lib/stamps/use-stamp-book";

import { CardEditor } from "./components/card-editor";
import { CreditsSheet } from "./components/credits-sheet";
import { DiscardDialog } from "./components/discard-dialog";
import { DrawingEditor } from "./components/drawing-editor";
import { FramePicker } from "./components/frame-picker";
import { PhotoEditor } from "./components/photo-editor";
import { SeasonPicker } from "./components/season-picker";

const PICTURES = ["drawing", "photo"] as const;
/** Leaves room for the choices below it on a small phone. */
const PREVIEW_WIDTH = 280;

export function LookStudioScreen() {
  const user = useAuthUser();
  return user && <LookStudio user={user} />;
}

function getStartingLook(user: AuthUser): ProfileLook {
  return (
    user.look ?? {
      picture: "photo",
      drawing: null,
      frame: null,
      cover: null,
      card: null,
      season: null,
    }
  );
}

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace("/settings");
}

function LookStudio({ user }: { user: AuthUser }) {
  const { t } = useTranslation();
  const saveProfile = useSaveProfile();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [saved] = useState(() => ({
    look: getStartingLook(user),
    avatarUrl: user.avatarUrl,
  }));
  const [look, setLook] = useState(saved.look);
  const [avatarUrl, setAvatarUrl] = useState(saved.avatarUrl);
  const [tab, setTab] = useState(
    () => LOOK_TABS.find((value) => value === params.tab) ?? "avatar",
  );
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [showsCredits, setShowsCredits] = useState(false);
  const [side, setSide] = useState<"front" | "back">("front");
  const { width } = useWindowDimensions();
  const stamps = useStampBook().data?.stamps ?? [];
  const card = getNameCard(look);
  const season = getShownSeason(look);
  const pickedStamps = card.stamps.flatMap(
    (city) => stamps.find((stamp) => stamp.city === city) ?? [],
  );

  const isPhotoChanged = avatarUrl !== saved.avatarUrl;
  const isChanged =
    isPhotoChanged || JSON.stringify(look) !== JSON.stringify(saved.look);

  function requestLeave() {
    if (saving) return;
    if (isChanged) setLeaving(true);
    else leave();
  }

  const onHardwareBack = useEffectEvent(() => {
    requestLeave();
    return true;
  });
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () =>
      onHardwareBack(),
    );
    return () => subscription.remove();
  }, []);

  function change(patch: Partial<ProfileLook>) {
    setLook((current) => ({ ...current, ...patch }));
  }

  function showPicture(picture: ProfileLook["picture"]) {
    change({
      picture,
      drawing:
        look.drawing ?? (picture === "drawing" ? makeDrawing("jonna") : null),
    });
  }

  async function save() {
    setSaving(true);
    try {
      await saveProfile({ look, ...(isPhotoChanged && { avatarUrl }) });
      toast.success(t("look.saved"));
      leave();
    } catch (error) {
      logger.error("Could not save the look", error);
      showErrorToast(t("look.saveFailed"));
      setSaving(false);
    }
  }

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <View className="w-full max-w-xl flex-1 self-center">
        <View className="flex-row items-center gap-3 px-4 py-2">
          <Pressable
            role="button"
            testID="look-close"
            aria-label={t("look.close")}
            onPress={requestLeave}
            className="h-10 w-10 items-center justify-center rounded-full bg-muted active:opacity-75"
          >
            <Icon as={X} size={19} />
          </Pressable>
          <Text
            role="heading"
            numberOfLines={1}
            className="flex-1 text-xl font-black"
          >
            {t("look.title")}
          </Text>
          <Button
            testID="look-save"
            size="sm"
            disabled={!isChanged || saving}
            onPress={() => void save()}
          >
            {saving && <ActivityIndicator size="small" />}
            <Text>{t("look.save")}</Text>
          </Button>
        </View>

        <View className="gap-3 px-4 pb-3">
          <View className="items-center overflow-hidden rounded-3xl py-2.5">
            {season && <SeasonScene key={season} season={season} />}
            <NameCard
              person={{
                name: user.name,
                avatarUrl,
                look,
                level: user.jlptLevel,
                city: user.city,
                stamps: {
                  count: stamps.length,
                  shown:
                    pickedStamps.length > 0 ? pickedStamps : stamps.slice(0, 3),
                },
              }}
              width={Math.min(width - 32, PREVIEW_WIDTH)}
              isLive
              side={side}
              onFlip={() => setSide(side === "front" ? "back" : "front")}
            />
          </View>
          <SegmentedControl
            label={t("look.title")}
            value={tab}
            options={LOOK_TABS.map((value) => ({
              value,
              label: t(`look.tabs.${value}`),
              name: t(`look.tabs.${value}`),
            }))}
            onValueChange={(next) => {
              setTab(next);
              setSide("front");
            }}
            style={{ height: 44 }}
          />
          {tab === "avatar" && (
            <View className="flex-row items-center gap-3">
              <View
                role="radiogroup"
                aria-label={t("look.pictureLabel")}
                className="flex-1 flex-row gap-5"
              >
                {PICTURES.map((picture) => {
                  const selected = look.picture === picture;
                  return (
                    <Pressable
                      key={picture}
                      role="radio"
                      aria-checked={selected}
                      testID={`look-picture-${picture}`}
                      hitSlop={10}
                      onPress={() => showPicture(picture)}
                      className="flex-row items-center gap-2 active:opacity-75"
                    >
                      <View
                        className={
                          selected
                            ? "h-5 w-5 rounded-full border-[6px] border-primary"
                            : "h-5 w-5 rounded-full border-2 border-muted-foreground"
                        }
                      />
                      <Text className="text-sm font-extrabold">
                        {t(`look.pictures.${picture}`)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Pressable
                role="button"
                testID="look-credits"
                hitSlop={10}
                onPress={() => setShowsCredits(true)}
                className="active:opacity-75"
              >
                <Text className="text-xs font-bold text-muted-foreground underline">
                  {t("look.credits.open")}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        <View className="flex-1">
          {tab === "frame" ? (
            <FramePicker
              name={user.name}
              avatarUrl={avatarUrl}
              look={look}
              onChange={(frame) => change({ frame })}
            />
          ) : tab === "card" ? (
            <CardEditor
              name={user.name}
              card={card}
              paper={getPaper(look)}
              cover={look.cover}
              onChange={(next, cover) =>
                change({ card: next, ...(cover && { cover }) })
              }
              onShowSide={setSide}
            />
          ) : tab === "season" ? (
            <SeasonPicker
              season={look.season}
              onChange={(next) => change({ season: next })}
            />
          ) : look.picture === "drawing" && look.drawing ? (
            <DrawingEditor
              drawing={look.drawing}
              onChange={(drawing) => change({ drawing })}
            />
          ) : (
            <PhotoEditor avatarUrl={avatarUrl} onChange={setAvatarUrl} />
          )}
        </View>
      </View>

      {leaving && (
        <DiscardDialog onKeep={() => setLeaving(false)} onDiscard={leave} />
      )}
      <CreditsSheet
        visible={showsCredits}
        onClose={() => setShowsCredits(false)}
      />
    </ScreenContainer>
  );
}
