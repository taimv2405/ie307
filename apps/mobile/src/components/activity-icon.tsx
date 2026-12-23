import { View } from "react-native";

import { Illustration } from "@/components/illustration";
import { Text } from "@/components/ui/text";
import { useActivities } from "@/lib/activities";
import { isReadyMade } from "@/lib/activities/activity-id";
import type { AnyActivityId } from "@/lib/activities/types";

type ActivityIconProps = {
  activityId: AnyActivityId;
  size: number;
};

/** Decorative only, so it is hidden from screen readers. */
export function ActivityIcon({ activityId, size }: ActivityIconProps) {
  const { getEmoji } = useActivities();

  if (isReadyMade(activityId)) {
    return <Illustration name={activityId} size={size} />;
  }
  return (
    <View
      accessible={false}
      aria-hidden
      className="items-center justify-center"
      style={{ width: size, height: size }}
    >
      <Text
        allowFontScaling={false}
        style={{ fontSize: size * 0.75, lineHeight: size }}
      >
        {getEmoji(activityId)}
      </Text>
    </View>
  );
}
