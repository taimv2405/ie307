import { Check } from "lucide-react-native";
import { View } from "react-native";
import Animated from "react-native-reanimated";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

const pop = {
  from: { opacity: 0, transform: [{ scale: 0.4 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};

type SentNoticeProps = {
  title: string;
  body: string;
  doneLabel: string;
  onDone: () => void;
};

/** Takes the place of a form once it is sent. */
export function SentNotice({
  title,
  body,
  doneLabel,
  onDone,
}: SentNoticeProps) {
  const ms = useMotionMs();
  return (
    <View className="items-center gap-2 py-4">
      <Animated.View
        style={{
          animationName: pop,
          animationDuration: ms(480),
          animationTimingFunction: LUCIAN_SPRING,
        }}
      >
        <View className="h-16 w-16 items-center justify-center rounded-full bg-success-container">
          <Icon as={Check} size={30} strokeWidth={3} className="text-success" />
        </View>
      </Animated.View>
      <Text role="alert" className="mt-2 text-center text-lg font-extrabold">
        {title}
      </Text>
      <Text className="text-center text-muted-foreground">{body}</Text>
      <Button
        testID="sent-done"
        className="mt-4 h-13 w-full sm:h-13"
        onPress={onDone}
      >
        <Text>{doneLabel}</Text>
      </Button>
    </View>
  );
}
