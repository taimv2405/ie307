import { useEffect, useEffectEvent, useState } from "react";
import { usePanGesture } from "react-native-gesture-handler";
import {
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { type Camera, type Flight, flyTo, planFlight } from "./projection";

export const FLIGHT_MS = 1100;

const MAX_FLING_SPEED = 420;
/** How quickly the globe slows down after a fling, per second. */
const GRIP = 2.4;
/** Degrees per second below which the globe stops. */
const MIN_SPEED = 2;
const MAX_TILT = 60;
/** A dropped frame must not make the globe jump. */
const MAX_FRAME_MS = 60;
const DEGREES = 180 / Math.PI;

type WorldCameraOptions = {
  goal: Camera;
  /** The camera flies to its goal whenever this changes. */
  goalKey: string;
  canDrag: boolean;
  isActive: boolean;
  globeRadius: number;
  width: number;
};

/**
 * Turning the globe draws all of its land again, so it only moves when there is
 * somewhere to go: to its goal, or wherever the learner drags it.
 */
export function useWorldCamera({
  goal,
  goalKey,
  canDrag,
  isActive,
  globeRadius,
  width,
}: WorldCameraOptions) {
  const reducedMotion = useReducedMotion();
  const camera = useSharedValue<Camera>(goal);
  const flight = useSharedValue<Flight | null>(null);
  /** The part of the flight that is done, from 0 to 1. */
  const flown = useSharedValue(1);
  const speed = useSharedValue(0);
  const isHeld = useSharedValue(false);
  const heldFrom = useSharedValue<Camera>(goal);
  const wasDragged = useSharedValue(false);

  /** The goal that the camera has come to rest at. */
  const [restingAt, setRestingAt] = useState<string | null>(null);
  const isMoving = isActive && !reducedMotion && restingAt !== goalKey;
  const rest = () => setRestingAt(goalKey);
  const wake = () => setRestingAt(null);

  const frame = useFrameCallback(({ timeSincePreviousFrame }) => {
    const elapsed = Math.min(timeSincePreviousFrame ?? 0, MAX_FRAME_MS);
    const current = flight.get();
    if (current) {
      const part = Math.min(1, flown.get() + elapsed / FLIGHT_MS);
      flown.set(part);
      camera.set(flyTo(current, part));
      if (part === 1) flight.set(null);
      return;
    }
    if (isHeld.get()) return;

    const seconds = elapsed / 1000;
    const slowed = speed.get() * (1 - Math.min(1, seconds * GRIP));
    if (Math.abs(slowed) < MIN_SPEED) {
      speed.set(0);
      scheduleOnRN(rest);
      return;
    }
    speed.set(slowed);
    const now = camera.get();
    camera.set({ ...now, lon: now.lon + slowed * seconds });
  }, false);

  const fly = useEffectEvent(() => {
    speed.set(0);
    if (reducedMotion) {
      camera.set(goal);
      return;
    }
    const from = camera.get();
    if (
      from.lat === goal.lat &&
      from.lon === goal.lon &&
      from.radius === goal.radius
    ) {
      return;
    }
    flight.set(planFlight(from, goal, { globeRadius, width }));
    flown.set(0);
  });

  useEffect(() => {
    fly();
  }, [goalKey]);

  useEffect(() => {
    frame.setActive(isMoving);
    return () => frame.setActive(false);
  }, [frame, isMoving]);

  const drag = usePanGesture({
    enabled: canDrag,
    minDistance: 6,
    onBegin: () => {
      "worklet";
      wasDragged.set(false);
    },
    onActivate: () => {
      "worklet";
      isHeld.set(true);
      wasDragged.set(true);
      flight.set(null);
      speed.set(0);
      heldFrom.set(camera.get());
      scheduleOnRN(wake);
    },
    onUpdate: ({ translationX, translationY }) => {
      "worklet";
      const { lat, lon, radius } = heldFrom.get();
      const tilted = lat + (translationY / radius) * DEGREES;
      camera.set({
        lat: Math.min(MAX_TILT, Math.max(-MAX_TILT, tilted)),
        lon: lon - (translationX / radius) * DEGREES,
        radius,
      });
    },
    onDeactivate: ({ velocityX }) => {
      "worklet";
      const fling = (-velocityX / camera.get().radius) * DEGREES;
      speed.set(Math.min(MAX_FLING_SPEED, Math.max(-MAX_FLING_SPEED, fling)));
    },
    onFinalize: () => {
      "worklet";
      isHeld.set(false);
    },
  });

  /** Tells a tap from the end of a drag, which browsers report as a press. */
  const isTap = () => !canDrag || !wasDragged.get();

  return { camera, drag, isTap };
}
