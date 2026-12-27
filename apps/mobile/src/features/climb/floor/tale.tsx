import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { toAppLanguage } from "@/lib/i18n";

import { URASHIMA } from "./urashima";
import { ListenButton } from "./word-list";

/** The story of the palace, as far as the learner has come. */
export function Tale({ station }: { station: number }) {
  const { t, i18n } = useTranslation();
  const pronounce = usePronunciation();
  const isVi = toAppLanguage(i18n.resolvedLanguage) === "vi";
  const next = station + 1;

  return (
    <View className="gap-3">
      <Text role="heading" className="text-lg font-extrabold">
        {t("climb.tale.title.palace")}
      </Text>
      <View className="overflow-hidden rounded-3xl border-2 border-outline">
        {URASHIMA.slice(0, station).map((line, index) => (
          <View
            key={line.text}
            testID={`tale-${index + 1}`}
            className="flex-row items-center gap-3 border-b border-border px-4 py-3"
          >
            <View className="min-w-0 flex-1">
              <Text className="text-[17px] font-bold leading-7">
                {line.text}
              </Text>
              <Text className="text-[13px] leading-5 text-muted-foreground">
                {line.reading}
              </Text>
              <Text className="mt-0.5 text-sm font-semibold leading-5">
                {isVi ? line.vi : line.en}
              </Text>
            </View>
            <ListenButton
              label={t("climb.words.listen", { text: line.text })}
              onPress={() => void pronounce(line.text)}
            />
          </View>
        ))}
        {next <= URASHIMA.length && (
          <Text className="px-4 py-3.5 text-sm font-semibold text-muted-foreground">
            {t("climb.tale.hidden", { station: next })}
          </Text>
        )}
      </View>
    </View>
  );
}
