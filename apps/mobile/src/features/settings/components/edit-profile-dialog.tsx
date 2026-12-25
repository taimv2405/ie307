import { JLPT_LEVELS, type JlptLevel } from "@ie307/contracts";
import { X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Modal,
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
import { useAuthUser } from "@/lib/auth";
import { useSaveProfile } from "@/lib/auth/use-save-profile";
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

type EditProfileDialogProps = {
  onClose: () => void;
};

export function EditProfileDialog({ onClose }: EditProfileDialogProps) {
  const { t } = useTranslation();
  const user = useAuthUser();
  const saveProfile = useSaveProfile();
  const ms = useMotionMs();

  const [name, setName] = useState(user?.name ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [jlptLevel, setJlptLevel] = useState<JlptLevel>(
    user?.jlptLevel ?? "N5",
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

  async function handleSave() {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setErrorText(t("auth.errors.nameShort"));
      return;
    }

    setSaving(true);
    setErrorText("");
    try {
      await saveProfile({
        name: trimmedName,
        bio: bio.trim() || null,
        jlptLevel,
      });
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
