import { Image } from "expo-image";
import {
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";
import { toast } from "sonner-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  useAuthActions,
  useAuthSessionMeta,
  useAuthUser,
  useHasRole,
} from "@/lib/auth";
import { logoutAccount, refreshAuthSession } from "@/lib/auth/auth-api";

function formatShortToken(token: string | null): string {
  if (!token) return "—";
  if (token.length <= 24) return token;
  return `${token.slice(0, 14)}…${token.slice(-6)}`;
}

function formatExpiry(expiresAt: number | null): string {
  if (!expiresAt) return "—";
  const remainingMin = Math.max(
    0,
    Math.round((expiresAt - Date.now()) / 60_000),
  );
  if (remainingMin >= 60 * 24) {
    return `${Math.round(remainingMin / (60 * 24))}d`;
  }
  return `${remainingMin}m`;
}

export function AccountCard() {
  const { t } = useTranslation();
  const user = useAuthUser();
  const isAdmin = useHasRole("admin");
  const { switchRole } = useAuthActions();
  const {
    accessToken,
    refreshToken,
    accessTokenExpiresAt,
    refreshTokenExpiresAt,
    rotationCount,
  } = useAuthSessionMeta();

  const [refreshing, setRefreshing] = useState(false);

  if (!user) {
    return null;
  }

  async function handleSignOut() {
    await logoutAccount();
  }

  function handleToggleRole() {
    const nextRole = isAdmin ? "learner" : "admin";
    switchRole(nextRole);
    toast.success(
      t("settings.account.roleSwitched", {
        role: t(`auth.roles.${nextRole}`),
      }),
    );
  }

  async function handleRefreshJwt() {
    setRefreshing(true);
    try {
      await refreshAuthSession();
      toast.success(t("settings.account.refreshSuccess"));
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : t("settings.account.refreshFailed");
      toast.error(msg);
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <View className="overflow-hidden rounded-3xl border-2 border-outline bg-card">
      <View className="h-1.5 w-full flex-row">
        <View className="flex-1 bg-primary" />
        <View className="bg-amber-400 w-20" />
      </View>

      <View className="gap-4 p-5">
        <View className="flex-row items-center gap-3.5">
          <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-outline bg-primary-container">
            {user.avatarUrl ? (
              <Image
                source={{ uri: user.avatarUrl }}
                style={{ width: 48, height: 48 }}
                contentFit="cover"
                accessibilityLabel={user.name}
              />
            ) : (
              <Icon
                as={isAdmin ? ShieldCheck : User}
                size={22}
                className="text-primary-container-foreground"
              />
            )}
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-lg font-extrabold">{user.name}</Text>
            <Text className="text-xs text-muted-foreground">{user.email}</Text>
          </View>
        </View>

        <View className="flex-row flex-wrap gap-2">
          <View className="rounded-full bg-primary-container px-3 py-1">
            <Text className="text-xs font-bold text-primary-container-foreground">
              {t("settings.account.roleLabel", {
                role: t(`auth.roles.${user.role}`),
              })}
            </Text>
          </View>
          <View className="rounded-full bg-muted px-3 py-1">
            <Text className="text-xs font-semibold text-muted-foreground">
              {t(`auth.providers.${user.provider}`)}
            </Text>
          </View>
        </View>

        <View className="gap-1.5 rounded-2xl border border-border bg-background/80 p-3.5">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <Icon as={KeyRound} size={14} className="text-primary" />
              <Text className="text-xs font-extrabold text-foreground">
                {t("settings.account.jwtSessionTitle")}
              </Text>
            </View>
            <Text className="text-[11px] font-bold text-primary">
              {t("settings.account.rotationBadge", { count: rotationCount })}
            </Text>
          </View>

          <Text className="font-mono text-[11px] text-muted-foreground">
            {t("settings.account.accessTokenLine", {
              token: formatShortToken(accessToken),
              ttl: formatExpiry(accessTokenExpiresAt),
            })}
          </Text>
          <Text className="font-mono text-[11px] text-muted-foreground">
            {t("settings.account.refreshTokenLine", {
              token: formatShortToken(refreshToken),
              ttl: formatExpiry(refreshTokenExpiresAt),
            })}
          </Text>
        </View>

        {isAdmin && (
          <View className="rounded-2xl border border-primary/40 bg-primary-container/40 px-3.5 py-2.5">
            <Text className="text-xs font-semibold text-foreground">
              {t("settings.account.adminAccessHint")}
            </Text>
          </View>
        )}

        <Button
          variant="secondary"
          size="sm"
          className="rounded-full border border-border"
          disabled={refreshing}
          onPress={handleRefreshJwt}
        >
          {refreshing ? (
            <ActivityIndicator size="small" />
          ) : (
            <>
              <Icon as={RefreshCw} size={15} />
              <Text className="text-xs font-extrabold">
                {t("settings.account.refreshJwt")}
              </Text>
            </>
          )}
        </Button>

        <View className="flex-row gap-2.5">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 rounded-full"
            onPress={handleToggleRole}
          >
            <Icon as={ShieldCheck} size={16} />
            <Text className="text-xs font-bold">
              {t("settings.account.switchRole")}
            </Text>
          </Button>

          <Button
            variant="destructive"
            size="sm"
            className="flex-1 rounded-full"
            onPress={handleSignOut}
          >
            <Icon as={LogOut} size={16} className="text-white" />
            <Text className="text-xs font-bold">
              {t("settings.account.signOut")}
            </Text>
          </Button>
        </View>
      </View>
    </View>
  );
}
