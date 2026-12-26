// Lucian UX/UI Prompt #037 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#037

import { Check, LockKeyhole, Plus, X } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { UserAvatar } from "@/components/user-avatar";
import { usePressed } from "@/hooks/use-pressed";
import { needsPassword, type SavedAccount } from "@/lib/auth";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import { LUCIAN_CARD_SHADOW, LUCIAN_LIGHT } from "../lucian-tokens";

const AVATAR_SIZE = 42;

const floatIn = {
  from: { opacity: 0, transform: [{ translateY: 8 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};

type AccountsCardProps = {
  accounts: readonly SavedAccount[];
  currentUserId: string | undefined;
  disabled: boolean;
  onChoose: (account: SavedAccount) => void;
  onForget: (account: SavedAccount) => void;
  onAdd: () => void;
};

/** Everyone who has signed in on this device. */
export function AccountsCard({
  accounts,
  currentUserId,
  disabled,
  onChoose,
  onForget,
  onAdd,
}: AccountsCardProps) {
  const { t } = useTranslation();
  const [removingId, setRemovingId] = useState<string | null>(null);

  return (
    <View style={[styles.card, LUCIAN_CARD_SHADOW, disabled && styles.busy]}>
      <Text role="heading" style={styles.title}>
        {t("auth.accounts.title")}
      </Text>

      {accounts.map((account, index) => {
        const { user } = account;
        return (
          <FloatIn key={user.id} order={index}>
            {removingId === user.id ? (
              <View style={styles.row}>
                <Text style={[styles.name, styles.flex]} numberOfLines={2}>
                  {t("auth.accounts.removeTitle", { name: user.name })}
                </Text>
                <SmallButton
                  testID={`account-keep-${user.id}`}
                  label={t("auth.accounts.keep")}
                  onPress={() => setRemovingId(null)}
                />
                <SmallButton
                  danger
                  testID={`account-remove-confirm-${user.id}`}
                  label={t("auth.accounts.remove")}
                  onPress={() => {
                    setRemovingId(null);
                    onForget(account);
                  }}
                />
              </View>
            ) : (
              <AccountRow
                account={account}
                isCurrent={user.id === currentUserId}
                disabled={disabled}
                onPress={() => onChoose(account)}
                onRemove={() => setRemovingId(user.id)}
              />
            )}
          </FloatIn>
        );
      })}

      <View style={styles.separator} />
      <FloatIn order={accounts.length}>
        <AddRow disabled={disabled} onPress={onAdd} />
      </FloatIn>
    </View>
  );
}

function FloatIn({ order, children }: { order: number; children: ReactNode }) {
  const ms = useMotionMs();
  return (
    <Animated.View
      style={{
        animationName: floatIn,
        animationDuration: ms(450),
        animationDelay: ms(32 * order),
        animationTimingFunction: LUCIAN_SPRING,
        animationFillMode: "both",
      }}
    >
      {children}
    </Animated.View>
  );
}

type AccountRowProps = {
  account: SavedAccount;
  isCurrent: boolean;
  disabled: boolean;
  onPress: () => void;
  onRemove: () => void;
};

function AccountRow({
  account,
  isCurrent,
  disabled,
  onPress,
  onRemove,
}: AccountRowProps) {
  const { t } = useTranslation();
  const { pressed, pressHandlers } = usePressed();
  const { user } = account;
  const isLocked = needsPassword(account);
  const lockedHint =
    user.provider === "google"
      ? t("auth.accounts.googleAgain")
      : t("auth.accounts.passwordAgain");

  return (
    // Next to each other, because a button may not hold another one.
    <View style={[styles.row, pressed && styles.rowPressed]}>
      <Pressable
        testID={`account-${user.id}`}
        role="button"
        accessibilityLabel={[user.name, user.email, isLocked && lockedHint]
          .filter(Boolean)
          .join(", ")}
        accessibilityState={{ selected: isCurrent, disabled }}
        disabled={disabled}
        onPress={onPress}
        {...pressHandlers}
        style={styles.rowMain}
      >
        <UserAvatar
          name={user.name}
          avatarUrl={user.avatarUrl}
          look={user.look}
          size={AVATAR_SIZE}
        />
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={1}>
            {user.name}
          </Text>
          <Text style={styles.email} numberOfLines={1}>
            {user.email}
          </Text>
          {isLocked && (
            <View style={styles.lockedLine}>
              <LockKeyhole
                size={11}
                strokeWidth={2.6}
                color={LUCIAN_LIGHT.warn}
              />
              <Text style={styles.lockedText} numberOfLines={1}>
                {lockedHint}
              </Text>
            </View>
          )}
        </View>
        {isCurrent && (
          <Check size={18} strokeWidth={2.8} color={LUCIAN_LIGHT.accent} />
        )}
      </Pressable>
      <Pressable
        testID={`account-remove-${user.id}`}
        role="button"
        accessibilityLabel={t("auth.accounts.removeLabel", { name: user.name })}
        disabled={disabled}
        hitSlop={4}
        onPress={onRemove}
        style={styles.removeBtn}
      >
        <X size={16} strokeWidth={2.4} color={LUCIAN_LIGHT.ink3} />
      </Pressable>
    </View>
  );
}

function AddRow({
  disabled,
  onPress,
}: {
  disabled: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { pressed, pressHandlers } = usePressed();
  return (
    <Pressable
      testID="account-add"
      role="button"
      disabled={disabled}
      onPress={onPress}
      {...pressHandlers}
      style={[styles.row, styles.addRow, pressed && styles.rowPressed]}
    >
      <View style={styles.addIcon}>
        <Plus size={20} strokeWidth={2.4} color={LUCIAN_LIGHT.ink2} />
      </View>
      <Text style={styles.name}>{t("auth.accounts.add")}</Text>
    </Pressable>
  );
}

type SmallButtonProps = {
  testID: string;
  label: string;
  danger?: boolean;
  onPress: () => void;
};

function SmallButton({
  testID,
  label,
  danger = false,
  onPress,
}: SmallButtonProps) {
  return (
    <Pressable
      testID={testID}
      role="button"
      hitSlop={4}
      onPress={onPress}
      style={[styles.smallBtn, danger && styles.smallBtnDanger]}
    >
      <Text style={[styles.smallText, danger && styles.smallTextDanger]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 30,
    backgroundColor: LUCIAN_LIGHT.surface,
    borderWidth: 1,
    borderColor: LUCIAN_LIGHT.line,
    paddingTop: 28,
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 4,
  },
  busy: { opacity: 0.55 },
  title: {
    marginHorizontal: 12,
    marginBottom: 12,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.8,
    color: LUCIAN_LIGHT.ink,
  },
  row: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 12,
    paddingRight: 4,
    borderRadius: 18,
  },
  rowPressed: { backgroundColor: LUCIAN_LIGHT.surface2 },
  rowMain: {
    flex: 1,
    minWidth: 0,
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    // Wide enough for the ornaments of a frame.
    gap: 18,
  },
  name: {
    fontSize: 15,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink,
  },
  email: {
    marginTop: 1,
    fontSize: 12.5,
    fontWeight: "500",
    color: LUCIAN_LIGHT.ink2,
  },
  lockedLine: {
    marginTop: 3,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  lockedText: {
    flexShrink: 1,
    fontSize: 11.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.warn,
  },
  removeBtn: {
    width: 40,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  separator: {
    height: 1,
    marginVertical: 6,
    marginHorizontal: 12,
    backgroundColor: LUCIAN_LIGHT.line,
  },
  addRow: { minHeight: 56, gap: 18 },
  addIcon: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: LUCIAN_LIGHT.surface2,
  },
  smallBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: LUCIAN_LIGHT.surface2,
  },
  smallBtnDanger: { backgroundColor: LUCIAN_LIGHT.danger },
  smallText: {
    fontSize: 13,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink,
  },
  smallTextDanger: { color: LUCIAN_LIGHT.accentInk },
});
