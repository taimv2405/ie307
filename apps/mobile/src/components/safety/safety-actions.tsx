import { Ban, Flag } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

import { SafetyDialog, type SafetyStep } from "./safety-dialog";

type SafetyActionsProps = {
  userId: number;
  name: string;
  roomId?: string;
  onBlocked: () => void;
};

/** Reports or blocks the person whose profile is open. */
export function SafetyActions(props: SafetyActionsProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState<SafetyStep | null>(null);

  return (
    <View className="w-full flex-row gap-2.5 border-t border-border pt-3">
      <Button
        testID="profile-report"
        variant="ghost"
        className="h-12 flex-1 sm:h-12"
        onPress={() => setStep("report")}
      >
        <Icon as={Flag} size={17} className="text-muted-foreground" />
        <Text className="text-[15px] text-muted-foreground">
          {t("safety.report")}
        </Text>
      </Button>
      <Button
        testID="profile-block"
        variant="ghost"
        className="h-12 flex-1 sm:h-12"
        onPress={() => setStep("block")}
      >
        <Icon as={Ban} size={17} className="text-destructive" />
        <Text className="text-[15px] text-destructive">
          {t("safety.block")}
        </Text>
      </Button>
      <SafetyDialog {...props} step={step} onClose={() => setStep(null)} />
    </View>
  );
}
