import { getBehindLine, type MaryState } from "@ie307/contracts";
import { useMutation } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { showErrorToast } from "@/components/toast";
import { Text } from "@/components/ui/text";
import { openLook } from "@/lib/mary/mary-api";
import { putMary } from "@/lib/mary/mary-games";
import { hasJapaneseVoice, sayLine } from "@/lib/mary/mary-sounds";

import { NightButton } from "./night-button";
import { RubyText } from "./night-text";

const SILENCE_MS = 900;

type BehindPanelProps = { game: MaryState };

export function BehindPanel({ game }: BehindPanelProps) {
  const { t } = useTranslation();
  const { haunting } = game.me;
  const line = getBehindLine(haunting);

  useEffect(() => {
    let stop: (() => void) | null = null;
    let isActive = true;
    const timer = setTimeout(() => {
      void hasJapaneseVoice().then((can) => {
        if (can && isActive) stop = sayLine(line.text, haunting);
      });
    }, SILENCE_MS);
    return () => {
      isActive = false;
      clearTimeout(timer);
      stop?.();
    };
  }, [haunting, line.text]);

  const look = useMutation({
    mutationFn: () => openLook(game),
    onSuccess: putMary,
    onError: () => showErrorToast(t("games.errors.action")),
  });

  return (
    <View testID="mary-behind" className="gap-4">
      <View className="items-center gap-2">
        <RubyText parts={line.parts} size={24} isCentered />
        <Text className="text-center text-sm leading-5 text-muted-foreground">
          {t(`mary.behind.meaning.${haunting}`)}
        </Text>
      </View>
      <NightButton
        testID="mary-turn-around"
        label={t(`mary.behind.look.${haunting}`)}
        isBusy={look.isPending}
        onPress={() => look.mutate()}
      />
      <Text className="text-center text-xs leading-4 text-muted-foreground">
        {t("mary.behind.hint")}
      </Text>
    </View>
  );
}
