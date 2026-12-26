import type { ClimbWish } from "@ie307/contracts";
import { Flag, PenLine, Trash2, Volume2 } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { showInfoToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { reportWish, takeWishDown } from "@/lib/climb/climb-api";
import { useWishMutation } from "@/lib/climb/use-climb";

import { WishStrip } from "./wish-strip";
import { BottomSheet } from "../components/bottom-sheet";

type WishSheetProps = {
  wish: ClimbWish;
  isMine: boolean;
  onClose: () => void;
  onRewrite: () => void;
  onOpenAuthor: () => void;
};

export function WishSheet({
  wish,
  isMine,
  onClose,
  onRewrite,
  onOpenAuthor,
}: WishSheetProps) {
  const { t } = useTranslation();
  const pronounce = usePronunciation();
  const takeDown = useWishMutation<void>(takeWishDown);
  const report = useWishMutation(reportWish);
  const { author } = wish;
  const hasFailed = takeDown.isError || report.isError;

  return (
    <BottomSheet
      title={
        isMine
          ? t("climb.wishes.mine")
          : t("climb.wishes.by", { name: author.name.split(" (")[0] })
      }
      closeLabel={t("climb.wishes.close")}
      onClose={onClose}
    >
      <View className="items-center rounded-3xl bg-[#26337a] pb-6">
        <WishStrip text={wish.text} color={wish.color} size={23} />
      </View>
      <Text className="text-center text-lg font-bold leading-7">
        {wish.text}
      </Text>
      {hasFailed && (
        <Text
          role="alert"
          className="text-center text-sm font-bold text-destructive"
        >
          {t("climb.wishes.failed")}
        </Text>
      )}
      <View className="flex-row gap-2.5">
        <Button
          testID="wish-listen"
          className="h-12 grow sm:h-12"
          onPress={() => void pronounce(wish.text)}
        >
          <Icon as={Volume2} size={18} className="text-primary-foreground" />
          <Text>{t("climb.wishes.listen")}</Text>
        </Button>
        {isMine && (
          <Button
            testID="wish-rewrite"
            variant="outline"
            className="h-12 grow sm:h-12"
            onPress={onRewrite}
          >
            <Icon as={PenLine} size={17} />
            <Text>{t("climb.wishes.rewrite")}</Text>
          </Button>
        )}
      </View>
      {isMine ? (
        <Button
          testID="wish-take-down"
          variant="ghost"
          disabled={takeDown.isPending}
          onPress={() => takeDown.mutate(undefined, { onSuccess: onClose })}
        >
          <Icon as={Trash2} size={17} className="text-destructive" />
          <Text className="text-destructive">{t("climb.wishes.takeDown")}</Text>
        </Button>
      ) : (
        <View className="flex-row items-center gap-3">
          <Pressable
            role="button"
            testID="wish-author"
            aria-label={t("social.profile.viewPartner", { name: author.name })}
            onPress={onOpenAuthor}
            className="min-w-0 flex-1 flex-row items-center gap-3 rounded-2xl py-1 pl-1.5 active:opacity-75"
          >
            <UserAvatar
              name={author.name}
              avatarUrl={author.avatarUrl}
              look={author.look}
              size={40}
            />
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} className="text-base font-extrabold">
                {author.name}
              </Text>
              <Text className="text-[13px] font-bold text-primary">
                {t("climb.wishes.profile")}
              </Text>
            </View>
          </Pressable>
          {/* Simulated learners' wishes are not in the database. */}
          {wish.id > 0 && (
            <Button
              testID="wish-report"
              variant="ghost"
              size="sm"
              disabled={report.isPending}
              onPress={() =>
                report.mutate(wish.id, {
                  onSuccess: () => {
                    showInfoToast(t("climb.wishes.reported"));
                    onClose();
                  },
                })
              }
            >
              <Icon as={Flag} size={16} className="text-muted-foreground" />
              <Text className="text-muted-foreground">
                {t("climb.wishes.report")}
              </Text>
            </Button>
          )}
        </View>
      )}
    </BottomSheet>
  );
}
