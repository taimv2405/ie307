import { CloudOff } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useTodaySync } from "@/lib/today";

/** Reassures that nothing is lost while the server is out of reach. */
export function UnsentNotice() {
  const { t } = useTranslation();
  const { hasUnsent } = useTodaySync();

  if (!hasUnsent) {
    return null;
  }

  return (
    <View
      aria-live="polite"
      testID="unsent"
      className="flex-row items-center gap-3 rounded-2xl bg-warm-container px-4 py-3"
    >
      <Icon as={CloudOff} size={20} className="text-warm" />
      <Text className="flex-1 text-sm font-bold text-warm">
        {t("sync.unsent")}
      </Text>
    </View>
  );
}
