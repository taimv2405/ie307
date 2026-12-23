import { ChevronDown, ChevronUp, RefreshCw } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, View } from "react-native";
import { toast } from "sonner-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAuthActions, useAuthSessionMeta, useHasRole } from "@/lib/auth";
import { refreshAuthSession } from "@/lib/auth/auth-api";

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

export function SessionDetails() {
  const { t } = useTranslation();
  const isAdmin = useHasRole("admin");
  const { switchRole } = useAuthActions();
  const {
    accessToken,
    refreshToken,
    accessTokenExpiresAt,
    refreshTokenExpiresAt,
    rotationCount,
  } = useAuthSessionMeta();

  const [expanded, setExpanded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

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
    <View className="border-t border-border">
      <Pressable
        role="button"
        aria-expanded={expanded}
        testID="session-details"
        className="min-h-14 flex-row items-center justify-between gap-3 px-5 active:opacity-70"
        onPress={() => setExpanded(!expanded)}
      >
        <Text className="shrink font-bold">
          {t("settings.account.sessionDetails")}
        </Text>
        <Icon
          as={expanded ? ChevronUp : ChevronDown}
          size={20}
          className="text-muted-foreground"
        />
      </Pressable>
      {expanded && (
        <View className="gap-3 px-5 pb-5">
          <View className="gap-1.5 rounded-2xl bg-muted p-4">
            <View className="flex-row flex-wrap items-center justify-between gap-x-3">
              <Text className="text-sm font-extrabold">
                {t("settings.account.jwtSessionTitle")}
              </Text>
              <Text className="text-sm text-muted-foreground">
                {t("settings.account.rotationBadge", { count: rotationCount })}
              </Text>
            </View>
            <Text className="font-mono text-xs text-muted-foreground">
              {t("settings.account.accessTokenLine", {
                token: formatShortToken(accessToken),
                ttl: formatExpiry(accessTokenExpiresAt),
              })}
            </Text>
            <Text className="font-mono text-xs text-muted-foreground">
              {t("settings.account.refreshTokenLine", {
                token: formatShortToken(refreshToken),
                ttl: formatExpiry(refreshTokenExpiresAt),
              })}
            </Text>
          </View>
          {isAdmin && (
            <Text className="text-sm text-muted-foreground">
              {t("settings.account.adminAccessHint")}
            </Text>
          )}
          <Button
            variant="secondary"
            size="sm"
            disabled={refreshing}
            onPress={() => void handleRefreshJwt()}
          >
            {refreshing ? (
              <ActivityIndicator size="small" />
            ) : (
              <>
                <Icon as={RefreshCw} size={16} />
                <Text className="text-sm">
                  {t("settings.account.refreshJwt")}
                </Text>
              </>
            )}
          </Button>
          <Button variant="outline" size="sm" onPress={handleToggleRole}>
            <Text className="text-sm">{t("settings.account.switchRole")}</Text>
          </Button>
        </View>
      )}
    </View>
  );
}
