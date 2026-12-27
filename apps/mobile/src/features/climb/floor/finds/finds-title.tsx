import { View } from "react-native";

import { Text } from "@/components/ui/text";

type FindsTitleProps = { title: string; hint: string };

export function FindsTitle({ title, hint }: FindsTitleProps) {
  return (
    <View>
      <Text role="heading" className="text-lg font-extrabold">
        {title}
      </Text>
      <Text className="text-sm font-semibold leading-5 text-muted-foreground">
        {hint}
      </Text>
    </View>
  );
}
