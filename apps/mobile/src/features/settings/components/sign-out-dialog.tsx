// Lucian UX/UI Prompt #436 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#436

import { createLucideIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { cubicBezier } from "react-native-reanimated";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { LUCIAN_EASE, useMotionMs } from "@/lib/motion";

const POP_IN = cubicBezier(0.3, 1.45, 0.5, 1);
const DROP_OUT = cubicBezier(0.5, 0, 0.75, 0);

const CLOSE_MS = 320;
const LEAVE_MS = 450;

// The "log out" icon in two parts, so the arrow can walk out of the door.
const DoorIcon = createLucideIcon("Door", [
  ["path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", key: "door" }],
]);
const ArrowIcon = createLucideIcon("ArrowOut", [
  ["path", { d: "m16 17 5-5-5-5", key: "head" }],
  ["path", { d: "M21 12H9", key: "line" }],
]);

const appear = {
  from: { opacity: 0, transform: [{ translateY: 14 }, { scale: 0.9 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
const disappear = {
  from: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
  to: { opacity: 0, transform: [{ translateY: 10 }, { scale: 0.92 }] },
};
const fadeIn = { from: { opacity: 0 }, to: { opacity: 1 } };
const fadeOut = { from: { opacity: 1 }, to: { opacity: 0 } };

type SignOutDialogProps = {
  onClose: () => void;
  onConfirm: () => void;
};

export function SignOutDialog({ onClose, onConfirm }: SignOutDialogProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const [phase, setPhase] = useState<"open" | "closing" | "leaving">("open");
  const closing = phase === "closing";
  const leaving = phase === "leaving";
  const closeMs = ms(CLOSE_MS);
  const leaveMs = ms(LEAVE_MS);

  useEffect(() => {
    if (phase === "open") {
      return;
    }
    const timer = setTimeout(
      phase === "closing" ? onClose : onConfirm,
      phase === "closing" ? closeMs : leaveMs,
    );
    return () => clearTimeout(timer);
  }, [phase, closeMs, leaveMs, onClose, onConfirm]);

  function cancel() {
    if (phase === "open") {
      setPhase("closing");
    }
  }

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={["portrait", "landscape"]}
      onRequestClose={cancel}
    >
      <View className="flex-1 items-center justify-center p-6">
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              animationName: closing ? fadeOut : fadeIn,
              animationDuration: ms(260),
              animationFillMode: "both",
            },
          ]}
        >
          <Pressable
            aria-hidden
            focusable={false}
            tabIndex={-1}
            testID="sign-out-backdrop"
            className="flex-1 bg-black/50"
            onPress={cancel}
          />
        </Animated.View>
        <Animated.View
          style={{
            width: "100%",
            maxWidth: 340,
            animationName: closing ? disappear : appear,
            animationDuration: closing ? closeMs : ms(550),
            animationTimingFunction: closing ? DROP_OUT : POP_IN,
            animationFillMode: "both",
          }}
        >
          <View
            role="alertdialog"
            aria-label={t("settings.signOutDialog.title")}
            className="rounded-3xl border-2 border-outline bg-card p-6"
          >
            <View className="mb-4 h-[60px] w-[60px] items-center justify-center rounded-[18px] bg-destructive-container">
              <View>
                <Icon as={DoorIcon} size={32} className="text-destructive" />
                <Animated.View
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      opacity: leaving ? 0 : 1,
                      transform: [{ translateX: leaving ? 18 : 0 }],
                      transitionProperty: ["transform", "opacity"],
                      transitionDuration: leaveMs,
                      transitionTimingFunction: LUCIAN_EASE,
                    },
                  ]}
                >
                  <Icon as={ArrowIcon} size={32} className="text-destructive" />
                </Animated.View>
              </View>
            </View>
            <Text role="heading" className="text-xl font-extrabold">
              {t("settings.signOutDialog.title")}
            </Text>
            <Text className="mb-6 mt-1.5 text-muted-foreground">
              {t("settings.signOutDialog.body")}
            </Text>
            <View className="flex-row gap-3">
              <Button
                variant="outline"
                testID="sign-out-cancel"
                className="h-13 flex-1 sm:h-13"
                disabled={leaving}
                onPress={cancel}
              >
                <Text>{t("settings.signOutDialog.cancel")}</Text>
              </Button>
              <Button
                variant="destructive"
                testID="sign-out-confirm"
                className="h-13 flex-1 sm:h-13"
                onPress={() => setPhase("leaving")}
              >
                <Text>{t("settings.account.signOut")}</Text>
              </Button>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}
