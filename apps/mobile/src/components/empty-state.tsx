import { View } from "react-native";

import { Illustration, type IllustrationName } from "@/components/illustration";
import { Text } from "@/components/ui/text";

type EmptyStateProps = {
  title: string;
  body: string;
  illustration?: IllustrationName;
};

export function EmptyState({ title, body, illustration }: EmptyStateProps) {
  return (
    <View className="w-full max-w-[720px] items-center gap-2 self-center px-4 pt-16">
      {illustration && (
        <View className="mb-4">
          <Illustration name={illustration} size={144} />
        </View>
      )}
      <Text variant="h3" className="text-center font-extrabold">
        {title}
      </Text>
      <Text className="text-center text-muted-foreground">{body}</Text>
    </View>
  );
}
