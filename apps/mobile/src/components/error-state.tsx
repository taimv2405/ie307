import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

type ErrorStateProps = {
  title: string;
  body: string;
  retryLabel: string;
  onRetry: () => void;
};

export function ErrorState({
  title,
  body,
  retryLabel,
  onRetry,
}: ErrorStateProps) {
  return (
    <View className="w-full max-w-[720px] items-center gap-2 self-center px-4 pt-16">
      <Text variant="h3" className="text-center">
        {title}
      </Text>
      <Text className="text-center text-muted-foreground">{body}</Text>
      <Button variant="outline" className="mt-4 rounded-full" onPress={onRetry}>
        <Text>{retryLabel}</Text>
      </Button>
    </View>
  );
}
