import type { ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

type EditorSectionProps = {
  title: string;
  hint?: string;
  /** Sits on the right of the title. */
  action?: ReactNode;
  children: ReactNode;
};

export function EditorSection({
  title,
  hint,
  action,
  children,
}: EditorSectionProps) {
  return (
    <View className="gap-2.5 px-4">
      <View className="min-h-8 flex-row items-center justify-between gap-3">
        <View className="min-w-0 flex-1">
          <Text role="heading" className="text-base font-black">
            {title}
          </Text>
          {hint && (
            <Text className="text-xs font-semibold text-muted-foreground">
              {hint}
            </Text>
          )}
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}
