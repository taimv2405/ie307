import { Play, Square } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

type ReadingPlayerProps = {
  isPlaying: boolean;
  onPlay: () => void;
  onStop: () => void;
};

export function ReadingPlayer({
  isPlaying,
  onPlay,
  onStop,
}: ReadingPlayerProps) {
  const { t } = useTranslation();

  return (
    <View className="w-full max-w-xl flex-row items-center self-center border-t border-border px-6 py-3">
      <Button onPress={isPlaying ? onStop : onPlay}>
        <Icon as={isPlaying ? Square : Play} size={18} />
        <Text>
          {isPlaying ? t("readings.player.stop") : t("readings.player.play")}
        </Text>
      </Button>
    </View>
  );
}
