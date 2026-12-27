import type { ReadingSummary } from "@ie307/contracts";
import { router } from "expo-router";
import { ChevronRight, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Modal, Pressable, View } from "react-native";

import { showErrorToast, showInfoToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { logger } from "@/lib/logger";

import { useDeleteReading } from "../use-readings";

type ReadingListItemProps = {
  reading: ReadingSummary;
};

export function ReadingListItem({ reading }: ReadingListItemProps) {
  const { t, i18n } = useTranslation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const deleteReading = useDeleteReading();

  const title = reading.title ?? t("readings.untitled");
  const date = new Date(reading.createdAt).toLocaleDateString(i18n.language, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const sentenceCount = t("readings.sentenceCount", {
    count: reading.sentenceCount,
  });

  function handleOpen() {
    router.push(`/readings/${reading.id}`);
  }

  function handleConfirmDelete() {
    deleteReading.mutate(reading.id, {
      onSuccess: () => {
        setConfirmOpen(false);
        showInfoToast(t("readings.delete.success"));
      },
      onError: (error) => {
        logger.error("reading: failed to delete reading", error);
        setConfirmOpen(false);
        showErrorToast(t("readings.delete.error"));
      },
    });
  }

  return (
    <>
      <View className="rounded-3xl border-2 border-outline bg-card p-4">
        <View className="flex-row items-center gap-2">
          <Pressable
            role="button"
            aria-label={`${title}, ${sentenceCount}, ${date}`}
            onPress={handleOpen}
            className="min-w-0 flex-1 active:opacity-75"
          >
            <Text
              className={
                reading.title
                  ? "text-lg font-extrabold text-card-foreground"
                  : "text-lg font-extrabold italic text-muted-foreground"
              }
              numberOfLines={1}
            >
              {title}
            </Text>
          </Pressable>

          <Pressable
            role="button"
            aria-label={t("readings.delete.action")}
            testID={`delete-reading-${reading.id}`}
            hitSlop={6}
            disabled={deleteReading.isPending}
            onPress={() => setConfirmOpen(true)}
            className="h-9 w-9 items-center justify-center rounded-xl bg-destructive-container active:opacity-75 disabled:opacity-50"
          >
            <Icon as={Trash2} size={16} className="text-destructive" />
          </Pressable>
        </View>

        <Pressable
          role="button"
          onPress={handleOpen}
          className="mt-1.5 gap-2.5 active:opacity-75"
        >
          {reading.preview ? (
            <Text
              className="text-sm leading-5 text-muted-foreground"
              numberOfLines={2}
            >
              {reading.preview}
            </Text>
          ) : null}

          <View className="flex-row items-center justify-between gap-2">
            <View className="rounded-full bg-primary-container px-2.5 py-0.5">
              <Text className="text-xs font-extrabold text-primary-container-foreground">
                {sentenceCount}
              </Text>
            </View>
            <View className="flex-row items-center gap-1">
              <Text className="text-xs font-semibold text-muted-foreground">
                {date}
              </Text>
              <Icon
                as={ChevronRight}
                size={15}
                className="text-muted-foreground"
              />
            </View>
          </View>
        </Pressable>
      </View>

      {/* Hộp thoại xác nhận xóa theo theme Sky Pastel của app */}
      <Modal
        visible={confirmOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!deleteReading.isPending) {
            setConfirmOpen(false);
          }
        }}
      >
        <View className="flex-1 items-center justify-center bg-black/45 px-6">
          <Pressable
            className="absolute inset-0"
            disabled={deleteReading.isPending}
            onPress={() => setConfirmOpen(false)}
          />
          <View className="w-full max-w-sm gap-4 rounded-3xl border-2 border-outline bg-card p-6">
            <View className="h-14 w-14 items-center justify-center self-center rounded-2xl bg-destructive-container">
              <Icon as={Trash2} size={24} className="text-destructive" />
            </View>

            <View className="gap-1.5">
              <Text className="text-center text-lg font-extrabold text-card-foreground">
                {t("readings.delete.title")}
              </Text>
              <Text className="text-center text-sm leading-5 text-muted-foreground">
                {t("readings.delete.body")}
              </Text>
            </View>

            <View className="flex-row gap-3 pt-1">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 rounded-2xl border-2 border-outline"
                disabled={deleteReading.isPending}
                onPress={() => setConfirmOpen(false)}
              >
                <Text className="text-sm font-extrabold text-foreground">
                  {t("readings.delete.cancel")}
                </Text>
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="flex-1 rounded-2xl"
                disabled={deleteReading.isPending}
                onPress={handleConfirmDelete}
              >
                {deleteReading.isPending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text className="text-sm font-extrabold text-white">
                    {t("readings.delete.confirm")}
                  </Text>
                )}
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
