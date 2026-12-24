import { JLPT_LEVELS, type JlptLevel } from "@ie307/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, Link2, Trash2, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";
import { toast } from "sonner-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";
import { updateProfile } from "@/lib/auth/auth-api";
import { useLearningPreferencesActions } from "@/lib/learning/preferences";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

const POP_IN = cubicBezier(0.3, 1.45, 0.5, 1);
const DROP_OUT = cubicBezier(0.5, 0, 0.75, 0);
const CLOSE_MS = 260;
const MAX_BIO_LENGTH = 240;

const appear = {
  from: { opacity: 0, transform: [{ translateY: 14 }, { scale: 0.92 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
const disappear = {
  from: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
  to: { opacity: 0, transform: [{ translateY: 10 }, { scale: 0.94 }] },
};
const fadeIn = { from: { opacity: 0 }, to: { opacity: 1 } };
const fadeOut = { from: { opacity: 1 }, to: { opacity: 0 } };

function pickWebImageAsDataUrl(): Promise<string | null> {
  return new Promise((resolve) => {
    if (Platform.OS !== "web" || typeof document === "undefined") {
      resolve(null);
      return;
    }

    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => resolve(null);
      reader.onload = () => {
        const raw = typeof reader.result === "string" ? reader.result : null;
        if (!raw) {
          resolve(null);
          return;
        }
        const img = new window.Image();
        img.onerror = () => resolve(raw);
        img.onload = () => {
          const size = 256;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(raw);
            return;
          }
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.src = raw;
      };
      reader.readAsDataURL(file);
    };
    input.click();
  });
}

type EditProfileDialogProps = {
  onClose: () => void;
};

export function EditProfileDialog({ onClose }: EditProfileDialogProps) {
  const { t } = useTranslation();
  const user = useAuthUser();
  const queryClient = useQueryClient();
  const { setLevel } = useLearningPreferencesActions();
  const ms = useMotionMs();

  const [name, setName] = useState(user?.name ?? "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    user?.avatarUrl ?? null,
  );
  const [bio, setBio] = useState(user?.bio ?? "");
  const [jlptLevel, setJlptLevel] = useState<JlptLevel>(
    user?.jlptLevel ?? "N5",
  );
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState(
    user?.avatarUrl?.startsWith("http") ? user.avatarUrl : "",
  );
  const [saving, setSaving] = useState(false);
  const [closing, setClosing] = useState(false);
  const [errorText, setErrorText] = useState("");

  const closeMs = ms(CLOSE_MS);

  useEffect(() => {
    if (!closing) return;
    const id = setTimeout(onClose, closeMs);
    return () => clearTimeout(id);
  }, [closing, closeMs, onClose]);

  if (!user) return null;

  function requestClose() {
    if (saving || closing) return;
    setClosing(true);
  }

  async function handlePickPhoto() {
    if (Platform.OS === "web") {
      const picked = await pickWebImageAsDataUrl();
      if (picked) {
        setAvatarUrl(picked);
        setShowUrlInput(false);
        setErrorText("");
      }
      return;
    }
    setShowUrlInput((prev) => !prev);
  }

  function handleApplyUrl() {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      setAvatarUrl(null);
      setShowUrlInput(false);
      return;
    }
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      setErrorText(t("settings.profile.invalidUrl"));
      return;
    }
    setAvatarUrl(trimmed);
    setShowUrlInput(false);
    setErrorText("");
  }

  async function handleSave() {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setErrorText(t("auth.errors.nameShort"));
      return;
    }

    setSaving(true);
    setErrorText("");
    try {
      await updateProfile({
        name: trimmedName,
        avatarUrl,
        bio: bio.trim() || null,
        jlptLevel,
      });
      setLevel(jlptLevel);
      void queryClient.invalidateQueries({ queryKey: ["socialLeaderboard"] });
      void queryClient.invalidateQueries({ queryKey: ["socialProfile"] });
      void queryClient.invalidateQueries({ queryKey: ["socialRooms"] });
      toast.success(t("settings.profile.saved"));
      setClosing(true);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : t("settings.profile.saveFailed");
      setErrorText(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={["portrait", "landscape"]}
      onRequestClose={requestClose}
    >
      <View className="flex-1 items-center justify-center p-5">
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              animationName: closing ? fadeOut : fadeIn,
              animationDuration: closeMs,
              animationFillMode: "both",
            },
          ]}
        >
          <Pressable
            aria-hidden
            focusable={false}
            tabIndex={-1}
            className="flex-1 bg-black/50"
            onPress={requestClose}
          />
        </Animated.View>

        <Animated.View
          style={{
            width: "100%",
            maxWidth: 400,
            maxHeight: "90%",
            animationName: closing ? disappear : appear,
            animationDuration: closing ? closeMs : ms(420),
            animationTimingFunction: closing ? DROP_OUT : POP_IN,
            animationFillMode: "both",
          }}
        >
          <View
            role="dialog"
            aria-label={t("settings.profile.editTitle")}
            className="max-h-full rounded-3xl border-2 border-outline bg-card p-6"
          >
            <View className="mb-4 flex-row items-center justify-between">
              <Text role="heading" className="text-xl font-extrabold">
                {t("settings.profile.editTitle")}
              </Text>
              <Pressable
                role="button"
                aria-label={t("settings.profile.cancel")}
                onPress={requestClose}
                hitSlop={8}
                className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70"
              >
                <Icon as={X} size={18} className="text-muted-foreground" />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Avatar preview & quick photo actions */}
              <View className="mb-5 items-center gap-3">
                <Pressable
                  role="button"
                  onPress={() => void handlePickPhoto()}
                  className="relative active:opacity-80"
                >
                  <UserAvatar
                    name={name.trim() || user.name}
                    avatarUrl={avatarUrl}
                    size={84}
                  />
                  <View className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-primary">
                    <Icon
                      as={Camera}
                      size={15}
                      className="text-primary-foreground"
                    />
                  </View>
                </Pressable>

                <View className="flex-row flex-wrap items-center justify-center gap-2">
                  <Pressable
                    role="button"
                    onPress={() => void handlePickPhoto()}
                    className="flex-row items-center gap-1.5 rounded-full bg-primary-container px-3.5 py-1.5 active:opacity-75"
                  >
                    <Icon
                      as={Camera}
                      size={14}
                      className="text-primary-container-foreground"
                    />
                    <Text className="text-xs font-bold text-primary-container-foreground">
                      {t("settings.profile.choosePhoto")}
                    </Text>
                  </Pressable>

                  <Pressable
                    role="button"
                    onPress={() => setShowUrlInput((prev) => !prev)}
                    className="flex-row items-center gap-1.5 rounded-full bg-muted px-3.5 py-1.5 active:opacity-75"
                  >
                    <Icon
                      as={Link2}
                      size={14}
                      className="text-muted-foreground"
                    />
                    <Text className="text-xs font-bold text-muted-foreground">
                      {t("settings.profile.pasteUrl")}
                    </Text>
                  </Pressable>

                  {avatarUrl && (
                    <Pressable
                      role="button"
                      onPress={() => {
                        setAvatarUrl(null);
                        setUrlDraft("");
                      }}
                      className="flex-row items-center gap-1 rounded-full bg-destructive-container px-3 py-1.5 active:opacity-75"
                    >
                      <Icon
                        as={Trash2}
                        size={13}
                        className="text-destructive"
                      />
                      <Text className="text-xs font-bold text-destructive">
                        {t("settings.profile.removePhoto")}
                      </Text>
                    </Pressable>
                  )}
                </View>

                {showUrlInput && (
                  <View className="w-full flex-row items-center gap-2 pt-1">
                    <TextInput
                      value={urlDraft}
                      onChangeText={setUrlDraft}
                      placeholder="https://example.com/avatar.jpg"
                      placeholderTextColor="#8E8A97"
                      autoCapitalize="none"
                      autoCorrect={false}
                      className="h-10 flex-1 rounded-xl border border-outline bg-muted/60 px-3 text-xs font-semibold text-foreground"
                    />
                    <Pressable
                      role="button"
                      onPress={handleApplyUrl}
                      className="h-10 items-center justify-center rounded-xl bg-primary px-3.5 active:opacity-80"
                    >
                      <Text className="text-xs font-bold text-primary-foreground">
                        {t("settings.profile.apply")}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>

              {/* Name field */}
              <View className="mb-3.5 gap-1.5">
                <Text className="text-xs font-bold text-muted-foreground">
                  {t("auth.fields.name")}
                </Text>
                <TextInput
                  testID="edit-profile-name"
                  value={name}
                  onChangeText={(value) => {
                    setName(value);
                    if (errorText) setErrorText("");
                  }}
                  placeholder={t("auth.placeholders.name")}
                  placeholderTextColor="#8E8A97"
                  editable={!saving}
                  className="h-12 rounded-2xl border-2 border-outline bg-muted/40 px-4 text-base font-bold text-foreground"
                />
              </View>

              {/* Current Japanese JLPT level selector */}
              <View className="mb-3.5 gap-1.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-xs font-bold text-muted-foreground">
                    {t("settings.profile.jlptLevelLabel")}
                  </Text>
                  <Text className="text-[11px] font-bold text-primary">
                    {t(`settings.learning.levels.${jlptLevel}`)}
                  </Text>
                </View>
                <View className="flex-row gap-1.5">
                  {JLPT_LEVELS.map((lv) => {
                    const selected = lv === jlptLevel;
                    return (
                      <Pressable
                        key={lv}
                        role="button"
                        testID={`edit-profile-level-${lv}`}
                        disabled={saving}
                        onPress={() => setJlptLevel(lv)}
                        className={cn(
                          "h-10 flex-1 items-center justify-center rounded-xl border-2",
                          selected
                            ? "border-primary bg-primary"
                            : "border-outline bg-muted/40 active:opacity-75",
                        )}
                      >
                        <Text
                          className={cn(
                            "text-xs font-black",
                            selected
                              ? "text-primary-foreground"
                              : "text-foreground",
                          )}
                        >
                          {lv}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Self-introduction / Bio field */}
              <View className="mb-3.5 gap-1.5">
                <View className="flex-row items-center justify-between">
                  <Text className="text-xs font-bold text-muted-foreground">
                    {t("settings.profile.bioLabel")}
                  </Text>
                  <Text
                    style={{ fontVariant: ["tabular-nums"] }}
                    className="text-[11px] font-bold text-muted-foreground"
                  >
                    {bio.length}/{MAX_BIO_LENGTH}
                  </Text>
                </View>
                <TextInput
                  testID="edit-profile-bio"
                  value={bio}
                  onChangeText={(value) => {
                    setBio(value.slice(0, MAX_BIO_LENGTH));
                    if (errorText) setErrorText("");
                  }}
                  placeholder={t("settings.profile.bioPlaceholder")}
                  placeholderTextColor="#8E8A97"
                  editable={!saving}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  maxLength={MAX_BIO_LENGTH}
                  className="min-h-24 rounded-2xl border-2 border-outline bg-muted/40 px-4 py-3 text-sm font-semibold leading-5 text-foreground"
                />
              </View>

              {/* Email (read-only) */}
              <View className="mb-4 gap-1.5">
                <Text className="text-xs font-bold text-muted-foreground">
                  {t("auth.fields.email")}
                </Text>
                <View className="h-11 justify-center rounded-2xl bg-muted/60 px-4">
                  <Text className="text-sm font-semibold text-muted-foreground">
                    {user.email}
                  </Text>
                </View>
              </View>

              {errorText.length > 0 && (
                <Text
                  role="alert"
                  className="mb-4 text-xs font-bold text-destructive"
                >
                  {errorText}
                </Text>
              )}

              <View className="flex-row gap-3">
                <Button
                  variant="outline"
                  className="h-12 flex-1"
                  disabled={saving}
                  onPress={requestClose}
                >
                  <Text>{t("settings.profile.cancel")}</Text>
                </Button>
                <Button
                  testID="edit-profile-save"
                  className="h-12 flex-1"
                  disabled={saving}
                  onPress={() => void handleSave()}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text>{t("settings.profile.save")}</Text>
                  )}
                </Button>
              </View>
            </ScrollView>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
