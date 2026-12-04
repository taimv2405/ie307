import { Import } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

type ImportFabProps = {
  onPress: () => void;
  disabled: boolean;
};

export function ImportFab({ onPress, disabled }: ImportFabProps) {
  const { t } = useTranslation();

  return (
    <Button
      className="absolute bottom-6 right-6 h-auto min-h-16 rounded-2xl px-6 py-3 shadow-md"
      onPress={onPress}
      disabled={disabled}
    >
      <Icon as={Import} size={24} />
      <Text className="text-lg font-extrabold">{t("collect.import")}</Text>
    </Button>
  );
}
