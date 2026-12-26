import { Children, Fragment, type ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

type SettingsSectionProps = { title: string; children: ReactNode };

/** A titled card with a line between its rows. */
export function SettingsSection({ title, children }: SettingsSectionProps) {
  return (
    <View className="mt-2 gap-3">
      <Text role="heading" className="text-xl font-extrabold">
        {title}
      </Text>
      <View className="rounded-3xl border-2 border-outline bg-card px-5">
        {Children.toArray(children).map((row, index) => (
          <Fragment key={index}>
            {index > 0 && <View className="h-px bg-border" />}
            {row}
          </Fragment>
        ))}
      </View>
    </View>
  );
}
