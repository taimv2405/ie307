import {
  MAX_READING_TEXT_LENGTH,
  MAX_READING_TITLE_LENGTH,
} from "@ie307/contracts";
import { Image } from "expo-image";
import { router, Stack } from "expo-router";
import { Check, CheckCircle2, Trash2, X } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { logger } from "@/lib/logger";
import { THEME } from "@/lib/theme";

import { ImportSourceBar } from "./components/import-source-bar";
import { useOcrImport } from "./use-ocr-import";
import { useCreateReading } from "./use-readings";

function estimateSentenceCount(rawText: string): number {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return 0;
  }
  return trimmed
    .split(/(?<=[.!?])\s+|(?<=[。！？])|\n{2,}/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0).length;
}

export function ImportReadingScreen() {
  const { t } = useTranslation();
  const { colorScheme } = useColorScheme();
  const palette = THEME[colorScheme ?? "light"];

  const [title, setTitle] = useState("");
  const [text, setText] = useState("");

  const createReading = useCreateReading();
  const ocr = useOcrImport({
    onTextExtracted: (extracted) => {
      setText((previous) => {
        const current = previous.trim();
        const combined = current ? `${current}\n\n${extracted}` : extracted;
        return combined.slice(0, MAX_READING_TEXT_LENGTH);
      });
    },
  });

  const isBusy = ocr.isScanning || createReading.isPending;
  const canSave = text.trim().length > 0 && !isBusy;
  const estimatedSentences = estimateSentenceCount(text);

  function handleSave() {
    if (!canSave) {
      return;
    }

    createReading.mutate(
      {
        title: title.trim() || undefined,
        text,
      },
      {
        onSuccess: (reading) => {
          router.replace(`/readings/${reading.id}`);
        },
        onError: (error) => {
          logger.error("reading import: failed to save reading", error);
          showErrorToast(
            t("readings.import.saveErrorTitle"),
            t("readings.import.saveErrorBody"),
          );
        },
      },
    );
  }

  return (
    <ScreenContainer>
      <Stack.Title>{t("readings.import.title")}</Stack.Title>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="w-full max-w-xl gap-4 self-center px-5 pb-8 pt-4"
          keyboardShouldPersistTaps="handled"
        >
          <ImportSourceBar
            disabled={isBusy}
            onCamera={() => void ocr.scanFromCamera()}
            onGallery={() => void ocr.scanFromGallery()}
            onPaste={() => void ocr.pasteFromClipboard()}
          />

          {ocr.isScanning && (
            <View
              aria-busy={true}
              className="flex-row items-center gap-3 rounded-3xl border-2 border-outline bg-primary-container px-5 py-4"
            >
              <ActivityIndicator size="small" color={palette.primary} />
              <Text className="flex-1 text-sm font-extrabold text-primary-container-foreground">
                {t("readings.import.scanning")}
              </Text>
            </View>
          )}

          {ocr.imageUri && !ocr.isScanning && (
            <View className="flex-row items-center gap-3.5 rounded-3xl border-2 border-outline bg-card p-3.5">
              <Image
                source={{ uri: ocr.imageUri }}
                style={{ width: 56, height: 56, borderRadius: 14 }}
                contentFit="cover"
              />
              <View className="flex-1 gap-1">
                <View className="flex-row items-center gap-1.5">
                  <Icon as={CheckCircle2} size={15} className="text-success" />
                  <Text className="text-xs font-extrabold uppercase tracking-wide text-success">
                    OCR
                  </Text>
                </View>
                <Text className="text-sm leading-5 text-muted-foreground">
                  {t("readings.import.ocrReady")}
                </Text>
              </View>
              <Pressable
                role="button"
                aria-label={t("readings.import.clearImage")}
                disabled={isBusy}
                onPress={ocr.clearImage}
                className="h-10 w-10 items-center justify-center rounded-full active:bg-muted"
              >
                <Icon as={X} size={20} className="text-muted-foreground" />
              </Pressable>
            </View>
          )}

          {/* Thẻ form chính: Tiêu đề + Nội dung sửa lỗi OCR */}
          <View className="gap-4 rounded-3xl border-2 border-outline bg-card p-5">
            <View className="gap-2">
              <Text className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
                {t("readings.import.titleLabel")}
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                maxLength={MAX_READING_TITLE_LENGTH}
                editable={!isBusy}
                placeholder={t("readings.import.titlePlaceholder")}
                placeholderTextColor={palette.mutedForeground}
                className="min-h-13 rounded-2xl border-2 border-outline bg-background px-4 py-3 text-base font-bold text-foreground"
              />
            </View>

            <View className="h-px bg-border" />

            <View className="gap-2.5">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="flex-1 text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
                  {t("readings.import.contentLabel")}
                </Text>
                {text.length > 0 && (
                  <Pressable
                    role="button"
                    disabled={isBusy}
                    onPress={() => setText("")}
                    className="flex-row items-center gap-1 rounded-full bg-destructive-container px-3 py-1 active:opacity-80"
                  >
                    <Icon as={Trash2} size={13} className="text-destructive" />
                    <Text className="text-xs font-extrabold text-destructive">
                      {t("readings.import.clearText")}
                    </Text>
                  </Pressable>
                )}
              </View>

              <TextInput
                value={text}
                onChangeText={setText}
                multiline
                textAlignVertical="top"
                maxLength={MAX_READING_TEXT_LENGTH}
                editable={!isBusy}
                placeholder={t("readings.import.contentPlaceholder")}
                placeholderTextColor={palette.mutedForeground}
                className="min-h-56 rounded-2xl border-2 border-outline bg-background p-4 text-base leading-6 text-foreground"
              />

              <View className="flex-row items-center justify-between gap-2 pt-1">
                <View className="rounded-full bg-primary-container px-3 py-1">
                  <Text
                    className="text-xs font-extrabold text-primary-container-foreground"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {t("readings.sentenceCount", { count: estimatedSentences })}
                  </Text>
                </View>
                <View className="rounded-full bg-muted px-3 py-1">
                  <Text
                    className="text-xs font-bold text-muted-foreground"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {t("readings.import.charCount", {
                      count: text.length,
                      max: MAX_READING_TEXT_LENGTH,
                    })}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Thanh đáy đồng bộ với ReadingPlayer & Button 3D của nhóm */}
        <View className="w-full max-w-xl self-center border-t border-border bg-background px-5 py-3">
          <Button
            size="lg"
            className="w-full"
            disabled={!canSave}
            onPress={handleSave}
            aria-busy={createReading.isPending}
          >
            {createReading.isPending ? (
              <ActivityIndicator
                size="small"
                color={palette.primaryForeground}
              />
            ) : (
              <Icon as={Check} size={20} className="text-primary-foreground" />
            )}
            <Text>
              {createReading.isPending
                ? t("readings.import.saving")
                : t("readings.import.save")}
            </Text>
          </Button>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
