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
      testID="import"
      className="absolute bottom-4 right-4 h-auto min-h-14 px-5 py-3"
      onPress={onPress}
    >
      <Icon as={Import} size={24} className="text-primary-foreground" />
      <Text className="text-lg font-extrabold">{t("collect.import")}</Text>
    </Button>
  );
}
