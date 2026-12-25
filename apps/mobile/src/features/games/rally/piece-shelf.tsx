import {
  RALLY_SPECIALS,
  type RallySpecial,
  type RallyState,
} from "@ie307/contracts";
import { CircleHelp, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

export const PIECE_SIGNS: Record<
  RallySpecial,
  { short: string; full: string }
> = {
  passive: { short: "られ", full: "〜られる" },
  causative: { short: "させ", full: "〜させる" },
  negative: { short: "ない", full: "〜ない" },
  times: { short: "回", full: "〜回" },
  companion: { short: "と", full: "〜と一緒に" },
  before: { short: "から", full: "〜てから" },
};

type PieceShelfProps = {
  state: RallyState;
  myUserId: number;
  partnerName: string;
};

export function PieceShelf({ state, myUserId, partnerName }: PieceShelfProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const mine = state.sides.find(({ playerId }) => playerId === myUserId);
  const theirs = state.sides.find(({ playerId }) => playerId !== myUserId);

  return (
    <>
      <Pressable
        role="button"
        testID="rally-shelf"
        aria-label={t("games.rally.guide.open")}
        onPress={() => setIsOpen(true)}
        className="h-9 flex-row items-center justify-between active:opacity-70"
      >
        <Signs owned={mine?.owned ?? []} isMine />
        <Icon as={CircleHelp} size={18} className="text-muted-foreground" />
        <Signs owned={theirs?.owned ?? []} />
      </Pressable>
      {isOpen && (
        <PieceGuide
          mine={mine?.owned ?? []}
          theirs={theirs?.owned ?? []}
          partnerName={partnerName}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}

function Signs({
  owned,
  isMine = false,
}: {
  owned: RallySpecial[];
  isMine?: boolean;
}) {
  return (
    <View className="flex-row gap-[3px]">
      {RALLY_SPECIALS.map((special) => {
        const isOwned = owned.includes(special);
        return (
          <View
            key={special}
            testID={`rally-sign-${isMine ? "mine" : "theirs"}-${special}${isOwned ? "-owned" : ""}`}
            className={cn(
              "h-6 w-[25px] items-center justify-center rounded-md border",
              isOwned
                ? "border-[#D9971B] bg-[#F2B93B]"
                : "border-dashed border-input",
            )}
          >
            <Text
              allowFontScaling={false}
              className={cn(
                "text-[10px] font-black leading-4",
                isOwned ? "text-[#4A2412]" : "text-muted-foreground opacity-60",
              )}
            >
              {PIECE_SIGNS[special].short}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

type PieceGuideProps = {
  mine: RallySpecial[];
  theirs: RallySpecial[];
  partnerName: string;
  onClose: () => void;
};

function PieceGuide({ mine, theirs, partnerName, onClose }: PieceGuideProps) {
  const { t } = useTranslation();
  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <Pressable
          aria-label={t("games.close")}
          onPress={onClose}
          className="min-h-10 flex-1"
        />
        <View
          testID="rally-guide"
          className="max-h-[88%] w-full max-w-xl self-center rounded-t-[30px] border-t-2 border-outline bg-card"
        >
          <SafeAreaView edges={["bottom"]}>
            <ScrollView contentContainerClassName="gap-3 px-5 pb-5 pt-4">
              <View className="flex-row items-center justify-between gap-3">
                <Text role="heading" className="flex-1 text-xl font-black">
                  {t("games.rally.guide.title")}
                </Text>
                <Pressable
                  role="button"
                  testID="rally-guide-close"
                  aria-label={t("games.close")}
                  onPress={onClose}
                  className="h-10 w-10 items-center justify-center rounded-full bg-muted active:opacity-75"
                >
                  <Icon as={X} size={18} />
                </Pressable>
              </View>
              <Text className="text-[13px] leading-5 text-muted-foreground">
                {t("games.rally.guide.body")}
              </Text>
              {RALLY_SPECIALS.map((special) => (
                <PieceCard
                  key={special}
                  special={special}
                  owners={[
                    ...(mine.includes(special) ? [t("social.chat.you")] : []),
                    ...(theirs.includes(special) ? [partnerName] : []),
                  ]}
                />
              ))}
            </ScrollView>
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}

export function PieceBadge({ special }: { special: RallySpecial }) {
  return (
    <Text className="rounded-lg bg-[#F2B93B] px-2 text-base font-black leading-7 text-[#4A2412]">
      {PIECE_SIGNS[special].full}
    </Text>
  );
}

export function PieceCard({
  special,
  owners = [],
}: {
  special: RallySpecial;
  owners?: string[];
}) {
  const { t } = useTranslation();
  return (
    <View className="gap-1 rounded-2xl border-2 border-outline p-3">
      <View className="flex-row flex-wrap items-center gap-2">
        <PieceBadge special={special} />
        <Text className="font-extrabold">
          {t(`games.rally.pieces.${special}.name`)}
        </Text>
        {owners.map((owner) => (
          <Text
            key={owner}
            numberOfLines={1}
            className="max-w-28 rounded-full bg-primary-container px-2 py-0.5 text-[11px] font-extrabold text-primary-container-foreground"
          >
            {owner}
          </Text>
        ))}
      </View>
      <Text className="text-[13px] leading-5 text-muted-foreground">
        {t(`games.rally.pieces.${special}.body`)}
      </Text>
    </View>
  );
}
