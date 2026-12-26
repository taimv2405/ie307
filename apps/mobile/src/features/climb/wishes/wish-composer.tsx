import {
  type ClimbWish,
  MAX_WISH_LENGTH,
  WISH_COLORS,
  type WishColor,
  wishTextSchema,
} from "@ie307/contracts";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useAuthUser } from "@/lib/auth";
import { hangWish } from "@/lib/climb/climb-api";
import { useWishMutation } from "@/lib/climb/use-climb";
import { toAppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { getWishIdeas } from "./wish-ideas";
import { WISH_PAPER, WishStrip } from "./wish-strip";
import { BottomSheet } from "../components/bottom-sheet";

type WishComposerProps = {
  current: ClimbWish | null;
  onClose: () => void;
};

export function WishComposer({ current, onClose }: WishComposerProps) {
  const { t, i18n } = useTranslation();
  const isVi = toAppLanguage(i18n.resolvedLanguage) === "vi";
  const level = useAuthUser()?.jlptLevel ?? "N5";
  const hang = useWishMutation(hangWish);
  const [text, setText] = useState(current?.text ?? "");
  const [color, setColor] = useState<WishColor>(current?.color ?? "pink");
  const parsed = wishTextSchema.safeParse(text);
  const isWrong = text.trim().length > 0 && !parsed.success;

  return (
    <BottomSheet
      title={t("climb.wishes.write")}
      closeLabel={t("climb.wishes.close")}
      onClose={onClose}
    >
      <View className="flex-row gap-4">
        <View className="min-w-0 flex-1 gap-2">
          <TextInput
            testID="wish-input"
            aria-label={t("climb.wishes.inputLabel")}
            value={text}
            onChangeText={setText}
            maxLength={MAX_WISH_LENGTH}
            placeholder={t("climb.wishes.placeholder")}
            placeholderTextColor="#8b98aa"
            multiline
            className={cn(
              "min-h-20 rounded-2xl border-2 bg-background px-3.5 py-3 text-lg leading-7 text-foreground",
              isWrong ? "border-warm" : "border-input",
            )}
            style={{ textAlignVertical: "top" }}
          />
          <Text
            className={cn(
              "text-[13px] font-semibold leading-5",
              isWrong ? "text-warm" : "text-muted-foreground",
            )}
          >
            {t("climb.wishes.rule", { max: MAX_WISH_LENGTH })}
          </Text>
        </View>
        <View className="min-w-24 items-center rounded-3xl bg-[#26337a] px-3 pb-4">
          <WishStrip
            text={text.trim() || t("climb.wishes.placeholder")}
            color={color}
            size={15}
          />
        </View>
      </View>

      <View
        role="radiogroup"
        aria-label={t("climb.wishes.color")}
        className="flex-row gap-2"
      >
        {WISH_COLORS.map((id) => (
          <Pressable
            key={id}
            role="radio"
            testID={`wish-color-${id}`}
            aria-checked={color === id}
            aria-label={t(`climb.wishes.colors.${id}`)}
            onPress={() => setColor(id)}
            className={cn(
              "h-11 w-11 items-center justify-center rounded-full border-[3px] active:opacity-75",
              color === id ? "border-primary" : "border-transparent",
            )}
          >
            <View
              className="h-8 w-8 rounded-full border border-black/15"
              style={{ backgroundColor: WISH_PAPER[id] }}
            />
          </Pressable>
        ))}
      </View>

      <View className="gap-2">
        <Text className="text-sm font-extrabold text-muted-foreground">
          {t("climb.wishes.ideas")}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {getWishIdeas(level).map((idea, index) => (
            <Pressable
              key={idea.text}
              role="button"
              testID={`wish-idea-${index}`}
              onPress={() => setText(idea.text)}
              className="rounded-2xl border-2 border-outline px-3 py-1.5 active:opacity-75"
            >
              <Text className="text-[15px] font-bold leading-6">
                {idea.text}
              </Text>
              <Text className="text-xs font-semibold text-muted-foreground">
                {isVi ? idea.vi : idea.en}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {hang.isError && (
        <Text
          role="alert"
          className="text-center text-sm font-bold text-destructive"
        >
          {t("climb.wishes.failed")}
        </Text>
      )}
      <Button
        testID="wish-hang"
        size="lg"
        className="h-14 sm:h-14"
        disabled={!parsed.success || hang.isPending}
        onPress={() => {
          if (!parsed.success) return;
          hang.mutate({ text: parsed.data, color }, { onSuccess: onClose });
        }}
      >
        <Text className="text-[17px] font-extrabold">
          {t("climb.wishes.hang")}
        </Text>
      </Button>
    </BottomSheet>
  );
}
