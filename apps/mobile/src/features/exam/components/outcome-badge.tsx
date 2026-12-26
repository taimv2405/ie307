import { Check, X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

/** Says pass or fail in words and with an icon, not by color alone. */
export function OutcomeBadge({ passed }: { passed: boolean }) {
  const { t } = useTranslation();
  const color = passed ? "text-success" : "text-destructive";
  return (
    <View
      className={cn(
        "flex-row items-center gap-1 rounded-full px-3 py-1.5",
        passed ? "bg-success-container" : "bg-destructive-container",
      )}
    >
      <Icon
        as={passed ? Check : X}
        size={14}
        strokeWidth={3}
        className={color}
      />
      <Text className={cn("text-xs font-extrabold", color)}>
        {passed ? t("exam.outcome.passed") : t("exam.outcome.failed")}
      </Text>
    </View>
  );
}
