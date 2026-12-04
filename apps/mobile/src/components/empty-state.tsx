import { View } from "react-native";

import { Text } from "@/components/ui/text";

type EmptyStateProps = {
  title: string;
  body: string;
};

export function EmptyState({ title, body }: EmptyStateProps) {
  return (
    <View className="w-full max-w-[720px] gap-2 self-center px-4 pt-16">
      <Text variant="h3" className="text-center">
        {title}
      </Text>
      <Text className="text-center text-muted-foreground">{body}</Text>
    </View>
  );
}
