import {
  Bell,
  BellRing,
  Clock,
  Minus,
  Plus,
  Send,
  X,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  formatReminderTime,
  useLearningPreferences,
  useLearningPreferencesActions,
} from "@/lib/learning/preferences";
import { logger } from "@/lib/logger";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";
import {
  hasReminderPermission,
  remindersSupported,
  requestReminderPermission,
  sendTestReminder,
} from "@/lib/reminders";
import { cn } from "@/lib/utils";

const POP_IN = cubicBezier(0.3, 1.45, 0.5, 1);
const DROP_OUT = cubicBezier(0.5, 0, 0.75, 0);
const CLOSE_MS = 240;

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

const REMINDER_PRESETS = [
  { label: "08:00", minutes: 8 * 60 },
  { label: "20:00", minutes: 20 * 60 },
  { label: "21:30", minutes: 21 * 60 + 30 },
] as const;

type ReminderDialogProps = {
  onClose: () => void;
};

export function ReminderDialog({ onClose }: ReminderDialogProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const { reminderEnabled, reminderMinutes } = useLearningPreferences();
  const { setReminderEnabled, stepReminderMinutes, setReminderMinutes } =
    useLearningPreferencesActions();
  const [closing, setClosing] = useState(false);

  const closeMs = ms(CLOSE_MS);
  const formattedTime = formatReminderTime(reminderMinutes);

  useEffect(() => {
    if (!closing) return;
    const id = setTimeout(onClose, closeMs);
    return () => clearTimeout(id);
  }, [closing, closeMs, onClose]);

  function requestClose() {
    if (closing) return;
    setClosing(true);
  }

  // A toast would sit behind the native modal, so the dialog says it itself.
  const [notice, setNotice] = useState<"blocked" | "testSent" | "testFailed">();
  const [busy, setBusy] = useState(false);
  const channelName = t("reminders.channelName");

  // Permission can be taken away in the phone's settings at any time.
  useEffect(() => {
    if (!remindersSupported || !reminderEnabled) return;
    let current = true;
    void hasReminderPermission().then((allowed) => {
      if (current && !allowed) setNotice("blocked");
    });
    return () => {
      current = false;
    };
  }, [reminderEnabled]);

  async function toggleReminder() {
    if (reminderEnabled || !remindersSupported) {
      setNotice(undefined);
      setReminderEnabled(!reminderEnabled);
      return;
    }
    setBusy(true);
    try {
      const allowed = await requestReminderPermission(channelName);
      setNotice(allowed ? undefined : "blocked");
      setReminderEnabled(allowed);
    } catch (error) {
      logger.error("Could not ask for notification permission", error);
      setNotice("blocked");
    } finally {
      setBusy(false);
    }
  }

  async function sendTest() {
    setBusy(true);
    try {
      const sent = await sendTestReminder({
        title: t("reminders.test.title"),
        body: t("reminders.test.body"),
        channelName,
      });
      setNotice(sent ? "testSent" : "blocked");
    } catch (error) {
      logger.error("Could not send a test reminder", error);
      setNotice("testFailed");
    } finally {
      setBusy(false);
    }
  }

  const noticeText = !remindersSupported
    ? t("settings.learning.reminderPhoneOnly")
    : notice === "blocked"
      ? t("settings.learning.reminderBlocked")
      : notice === "testSent"
        ? t("settings.learning.reminderTestSent")
        : notice === "testFailed"
          ? t("settings.learning.reminderTestFailed")
          : null;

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
            maxWidth: 350,
            animationName: closing ? disappear : appear,
            animationDuration: closing ? closeMs : ms(400),
            animationTimingFunction: closing ? DROP_OUT : POP_IN,
            animationFillMode: "both",
          }}
        >
          <View
            role="dialog"
            aria-label={t("settings.learning.reminderTitle")}
            className="rounded-3xl border-2 border-outline bg-card p-6"
          >
            <View className="mb-4 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2.5">
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
                  <Icon
                    as={reminderEnabled ? BellRing : Bell}
                    size={18}
                    className="text-primary-container-foreground"
                  />
                </View>
                <Text role="heading" className="text-lg font-extrabold">
                  {t("settings.learning.reminderTitle")}
                </Text>
              </View>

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

            {/* Enable / Disable switch */}
            <View className="mb-4 flex-row items-center justify-between rounded-2xl bg-muted/60 px-4 py-3">
              <Text className="text-sm font-bold text-foreground">
                {reminderEnabled
                  ? t("settings.learning.reminderOn", { time: formattedTime })
                  : t("settings.learning.reminderOff")}
              </Text>
              <Pressable
                role="switch"
                aria-checked={reminderEnabled}
                aria-label={t("settings.learning.reminderTitle")}
                testID="reminder-switch"
                hitSlop={8}
                disabled={busy}
                onPress={() => void toggleReminder()}
                className={cn(
                  "h-8 w-14 justify-center rounded-full p-1",
                  reminderEnabled ? "bg-primary" : "bg-muted-foreground/30",
                )}
              >
                <Animated.View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: "#FFFFFF",
                    transform: [{ translateX: reminderEnabled ? 24 : 0 }],
                    transitionProperty: "transform",
                    transitionDuration: ms(320),
                    transitionTimingFunction: LUCIAN_SPRING,
                  }}
                />
              </Pressable>
            </View>

            {noticeText !== null && (
              <Text
                role="status"
                testID="reminder-notice"
                className="-mt-1 mb-4 px-1 text-xs font-semibold text-muted-foreground"
              >
                {noticeText}
              </Text>
            )}

            {/* Time adjuster */}
            <View
              className={cn(
                "mb-5 gap-3 rounded-2xl border border-outline bg-muted/40 p-3.5",
                !reminderEnabled && "opacity-50",
              )}
              pointerEvents={reminderEnabled ? "auto" : "none"}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  <Icon
                    as={Clock}
                    size={15}
                    className="text-muted-foreground"
                  />
                  <Text className="text-xs font-bold text-muted-foreground">
                    {t("settings.learning.reminderTimeLabel")}
                  </Text>
                </View>

                <View className="flex-row items-center gap-2">
                  <Pressable
                    role="button"
                    aria-label="-15m"
                    hitSlop={6}
                    onPress={() => stepReminderMinutes(-15)}
                    className="h-9 w-9 items-center justify-center rounded-xl bg-card active:opacity-75"
                  >
                    <Icon as={Minus} size={15} className="text-foreground" />
                  </Pressable>
                  <Text className="min-w-[58px] text-center text-lg font-extrabold">
                    {formattedTime}
                  </Text>
                  <Pressable
                    role="button"
                    aria-label="+15m"
                    hitSlop={6}
                    onPress={() => stepReminderMinutes(15)}
                    className="h-9 w-9 items-center justify-center rounded-xl bg-card active:opacity-75"
                  >
                    <Icon as={Plus} size={15} className="text-foreground" />
                  </Pressable>
                </View>
              </View>

              <View className="flex-row gap-2">
                {REMINDER_PRESETS.map((preset) => {
                  const selected = preset.minutes === reminderMinutes;
                  return (
                    <Pressable
                      key={preset.label}
                      role="button"
                      onPress={() => setReminderMinutes(preset.minutes)}
                      className={cn(
                        "flex-1 items-center rounded-xl py-2 active:opacity-75",
                        selected ? "bg-primary-container" : "bg-card",
                      )}
                    >
                      <Text
                        className={cn(
                          "text-xs font-extrabold",
                          selected
                            ? "text-primary-container-foreground"
                            : "text-muted-foreground",
                        )}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {remindersSupported && reminderEnabled && (
              <Button
                variant="outline"
                testID="reminder-test"
                className="mb-3 h-12 w-full"
                disabled={busy}
                onPress={() => void sendTest()}
              >
                <Icon as={Send} size={16} className="text-foreground" />
                <Text>{t("settings.learning.reminderTest")}</Text>
              </Button>
            )}

            <Button className="h-12 w-full" onPress={requestClose}>
              <Text>{t("followUp.done")}</Text>
            </Button>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
