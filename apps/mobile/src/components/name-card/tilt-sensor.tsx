import { Platform } from "react-native";
import {
  SensorType,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedSensor,
  useSharedValue,
} from "react-native-reanimated";

type TiltSensorProps = { x: SharedValue<number>; y: SharedValue<number> };

/** How much of a full turn of the phone already tilts the card all the way. */
const SENSITIVITY = 2.4;
/** iOS and Android measure gravity in opposite directions. */
const DIRECTION = Platform.OS === "ios" ? -1 : 1;

/** Follows how the phone is held, from -1 to 1 on both axes. Draws nothing. */
export function TiltSensor({ x, y }: TiltSensorProps) {
  const gravity = useAnimatedSensor(SensorType.GRAVITY, { interval: 33 });
  // People hold their phone at different angles; theirs counts as straight.
  const restX = useSharedValue<number | null>(null);
  const restY = useSharedValue<number | null>(null);

  useAnimatedReaction(
    () => gravity.sensor.get(),
    ({ x: gx, y: gy, z: gz }) => {
      const strength = Math.hypot(gx, gy, gz);
      if (strength === 0) return;
      const nowX = (gx / strength) * DIRECTION;
      const nowY = (gy / strength) * DIRECTION;
      const fromX = restX.get() ?? nowX;
      const fromY = restY.get() ?? nowY;
      restX.set(fromX + (nowX - fromX) * 0.015);
      restY.set(fromY + (nowY - fromY) * 0.015);

      const toX = Math.max(-1, Math.min(1, (nowX - fromX) * SENSITIVITY));
      const toY = Math.max(-1, Math.min(1, (nowY - fromY) * SENSITIVITY));
      x.set(x.get() + (toX - x.get()) * 0.18);
      y.set(y.get() + (toY - y.get()) * 0.18);
    },
  );

  return null;
}
