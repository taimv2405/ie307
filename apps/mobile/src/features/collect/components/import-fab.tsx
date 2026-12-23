import { Import } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

type ImportFabProps = {
  onPress?: () => void;
};

export function ImportFab({ onPress }: ImportFabProps) {
  const { t } = useTranslation();

  return (
    <Button
      variant="outline"
      // Lighter than the filled buttons it floats over while scrolling.
      className="absolute bottom-4 right-4 h-auto min-h-14 border-2 border-b-4 border-outline bg-card px-5 py-3 dark:border-outline dark:bg-card"
      onPress={onPress}
    >
      <Icon as={Import} size={24} className="text-primary" />
      <Text className="text-lg font-extrabold text-primary">
        {t("collect.import")}
      </Text>
    </Button>
  );
}
