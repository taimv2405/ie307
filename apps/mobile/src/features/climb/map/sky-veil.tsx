import { View } from "react-native";
import Animated, {
  interpolate,
  type SharedValue,
  useAnimatedStyle,
} from "react-native-reanimated";

/** The lower edge fades out in steps, as a gradient cannot change its color. */
const STEP_HEIGHT = 3;
const STEP_COUNT = 10;
/** Scrolled this far, the map starts to pass below the header. */
const APPEARS_WITHIN = 36;

type SkyVeilProps = {
  width: number;
  /** Height of the header it lies behind. */
  height: number;
  color: SharedValue<string>;
  scrollY: SharedValue<number>;
};

/**
 * Sky behind the header, so that the floors fade out below it instead of
 * running through the title. At the very top there is only the real sky.
 */
export function SkyVeil({ width, height, color, scrollY }: SkyVeilProps) {
  const fill = useAnimatedStyle(() => ({ backgroundColor: color.get() }));
  const appear = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [0, APPEARS_WITHIN], [0, 1], "clamp"),
  }));
  const solidHeight = Math.round(height - (STEP_HEIGHT * STEP_COUNT) / 3);

  return (
    <View
      style={{ position: "absolute", top: 0, width, pointerEvents: "none" }}
    >
      <Animated.View style={appear}>
        <Animated.View style={[{ height: solidHeight }, fill]} />
        {Array.from({ length: STEP_COUNT }, (_, index) => (
          <Animated.View
            key={index}
            style={[
              {
                height: STEP_HEIGHT,
                opacity: 1 - (index + 1) / (STEP_COUNT + 1),
              },
              fill,
            ]}
          />
        ))}
      </Animated.View>
    </View>
  );
}
