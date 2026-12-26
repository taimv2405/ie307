// Lucian UX/UI Prompt #011 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#011

import type { RallyAction, RallyStamp } from "@ie307/contracts";
import { RALLY_STAMPS } from "@ie307/contracts";
import { Image } from "expo-image";
import { Trash2 } from "lucide-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import { ACTION_ART, CURTAIN, INK, PAPER } from "./rally-art";
import type { Point, Size } from "./stage-plan";

const ITEM = 64;
const HEIGHT = 84;
const popOut = {
  from: { opacity: 0, transform: [{ translateY: 22 }, { scale: 0.3 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

type StageMenuProps = {
  at: Point;
  gap: number;
  size: Size;
  count: number;
  testID: string;
  onClose: () => void;
  children: ReactNode;
};

function StageMenu({
  at,
  gap,
  size,
  count,
  testID,
  onClose,
  children,
}: StageMenuProps) {
  const { t } = useTranslation();
  const width = count * ITEM + 16;
  const left = Math.min(size.width - width - 6, Math.max(6, at.x - width / 2));
  const above = at.y - HEIGHT - gap;
  const top =
    above > 8 ? above : Math.min(size.height - HEIGHT - 6, at.y + gap);

  return (
    <View style={{ position: "absolute", ...size }}>
      <Pressable
        testID="rally-menu-close"
        aria-label={t("games.close")}
        onPress={onClose}
        className="absolute inset-0 bg-black/25"
      />
      <View
        testID={testID}
        style={{
          position: "absolute",
          left,
          top,
          width,
          height: HEIGHT,
          backgroundColor: PAPER,
          borderColor: INK,
        }}
        className="flex-row items-center justify-center rounded-[26px] border-2"
      >
        {children}
      </View>
    </View>
  );
}

function MenuItem({
  index,
  testID,
  label,
  isOn = false,
  onPress,
  children,
}: {
  index: number;
  testID: string;
  label: string;
  isOn?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const ms = useMotionMs();
  return (
    <Animated.View
      style={{
        width: ITEM,
        animationName: popOut,
        animationDuration: ms(420),
        animationDelay: ms(index * 45),
        animationTimingFunction: LUCIAN_SPRING,
        animationFillMode: "both",
      }}
    >
      <Pressable
        role="button"
        testID={testID}
        aria-label={label}
        aria-selected={isOn}
        onPress={onPress}
        style={isOn ? { backgroundColor: "#F6DDB0" } : undefined}
        className="h-[72px] items-center justify-center gap-0.5 rounded-2xl active:opacity-60"
      >
        {children}
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.15}
          style={{ color: INK }}
          className="text-[11px] font-extrabold leading-4"
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

type ActionMenuProps = {
  at: Point;
  gap: number;
  size: Size;
  actions: RallyAction[];
  onPick: (action: RallyAction) => void;
  onClose: () => void;
};

export function ActionMenu({ actions, onPick, ...menu }: ActionMenuProps) {
  const { t } = useTranslation();
  return (
    <StageMenu testID="rally-actions" count={actions.length} {...menu}>
      {actions.map((action, index) => (
        <MenuItem
          key={action}
          index={index}
          testID={`rally-action-${action}`}
          label={t(`games.rally.actions.${action}`)}
          onPress={() => onPick(action)}
        >
          <Image
            source={ACTION_ART[action]}
            style={{ width: 40, height: 40 }}
            contentFit="contain"
          />
        </MenuItem>
      ))}
    </StageMenu>
  );
}

type StampMenuProps = {
  at: Point;
  size: Size;
  stamp: RallyStamp;
  onPick: (stamp: RallyStamp) => void;
  onDelete: () => void;
  onClose: () => void;
};

export function StampMenu({
  stamp,
  onPick,
  onDelete,
  ...menu
}: StampMenuProps) {
  const { t } = useTranslation();
  return (
    <StageMenu testID="rally-stamps" count={5} gap={34} {...menu}>
      {RALLY_STAMPS.map((option, index) => (
        <MenuItem
          key={option}
          index={index}
          testID={`rally-stamp-${option}`}
          label={t(
            option === "not"
              ? "games.rally.stamps.not"
              : "games.rally.stamps.times",
            { count: option === "not" ? 0 : option },
          )}
          isOn={option === stamp}
          onPress={() => onPick(option)}
        >
          <Text
            allowFontScaling={false}
            style={{ color: option === "not" ? CURTAIN.main : INK }}
            className="text-[22px] font-black leading-8"
          >
            {option === "not" ? "✕" : `×${option}`}
          </Text>
        </MenuItem>
      ))}
      <MenuItem
        index={4}
        testID="rally-arrow-delete"
        label={t("games.rally.delete")}
        onPress={onDelete}
      >
        <View className="h-8 items-center justify-center">
          <Icon as={Trash2} size={22} color={INK} />
        </View>
      </MenuItem>
    </StageMenu>
  );
}
