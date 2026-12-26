import { useEffect, useEffectEvent } from "react";
import { usePanGesture } from "react-native-gesture-handler";
import {
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";

import { type Camera, type Flight, flyTo, planFlight } from "./projection";

export const FLIGHT_MS = 1100;

/** Degrees per second while looking for someone. */
const SPIN_SPEED = 170;
const MAX_FLING_SPEED = 420;
/** How quickly the globe takes on another speed, per second. */
const GRIP = 2.4;
/** At rest the globe sways this many degrees to each side. */
const SWAY = 14;
const SWAY_RATE = 0.3;
/** Swaying is slow enough for half of the frames. */
const SWAY_FRAME_MS = 30;
const MAX_TILT = 60;
/** A dropped frame must not make the globe jump. */
const MAX_FRAME_MS = 60;
const DEGREES = 180 / Math.PI;

type WorldCameraOptions = {
  goal: Camera;
  /** The camera flies to its goal whenever this changes. */
  goalKey: string;
  /** Whether the whole globe is the goal, so that it can turn. */
  isGlobe: boolean;
  isSpinning: boolean;
  canDrag: boolean;
  isActive: boolean;
  globeRadius: number;
  width: number;
};

export function useWorldCamera({
  goal,
  goalKey,
  isGlobe,
  isSpinning,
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
  const wantedSpeed = useSharedValue(0);
  const canTurn = useSharedValue(isGlobe);
  const isHeld = useSharedValue(false);
  const heldFrom = useSharedValue<Camera>(goal);
  const wasDragged = useSharedValue(false);
  const sway = useSharedValue({ lon: goal.lon, phase: 0, waited: 0 });

  const frame = useFrameCallback(({ timeSincePreviousFrame }) => {
    const elapsed = Math.min(timeSincePreviousFrame ?? 0, MAX_FRAME_MS);
    const seconds = elapsed / 1000;
    const current = flight.get();
    if (current) {
      const part = Math.min(1, flown.get() + elapsed / FLIGHT_MS);
      flown.set(part);
      const next = flyTo(current, part);
      camera.set(next);
      if (part === 1) {
        flight.set(null);
        sway.set({ lon: next.lon, phase: 0, waited: 0 });
      }
      return;
    }
    if (!canTurn.get() || isHeld.get()) return;

    const now = camera.get();
    const wanted = wantedSpeed.get();
    const turning =
      speed.get() + (wanted - speed.get()) * Math.min(1, seconds * GRIP);
    speed.set(turning);
    if (Math.abs(turning) > 2) {
      const lon = now.lon + turning * seconds;
      camera.set({ ...now, lon });
      sway.set({ lon, phase: 0, waited: 0 });
      return;
    }
    const { lon, phase, waited } = sway.get();
    if (waited + elapsed < SWAY_FRAME_MS) {
      sway.set({ lon, phase, waited: waited + elapsed });
      return;
    }
    const swayed = phase + ((waited + elapsed) / 1000) * SWAY_RATE;
    sway.set({ lon, phase: swayed, waited: 0 });
    camera.set({ ...now, lon: lon + SWAY * Math.sin(swayed) });
  }, false);

  const fly = useEffectEvent(() => {
    if (reducedMotion) {
      camera.set(goal);
      sway.set({ lon: goal.lon, phase: 0, waited: 0 });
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
    const wasSpinning = Math.abs(speed.get()) > SPIN_SPEED / 4;
    flight.set(planFlight(from, goal, { globeRadius, width }, wasSpinning));
    flown.set(0);
    speed.set(0);
  });

  useEffect(() => {
    canTurn.set(isGlobe && !reducedMotion);
    wantedSpeed.set(isSpinning && !reducedMotion ? SPIN_SPEED : 0);
  }, [canTurn, isGlobe, isSpinning, reducedMotion, wantedSpeed]);

  useEffect(() => {
    fly();
  }, [goalKey]);

  useEffect(() => {
    if (!isActive || reducedMotion) return;
    frame.setActive(true);
    // A map stands still once the camera is there.
    const timer = isGlobe
      ? null
      : setTimeout(() => frame.setActive(false), FLIGHT_MS * 2.5);
    return () => {
      if (timer) clearTimeout(timer);
      frame.setActive(false);
    };
  }, [frame, goalKey, isActive, isGlobe, reducedMotion]);

  const isDraggable = canDrag && isGlobe;
  const drag = usePanGesture({
    enabled: isDraggable,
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
      sway.set({ lon: camera.get().lon, phase: 0, waited: 0 });
    },
  });

  /** Tells a tap from the end of a drag, which browsers report as a press. */
  const isTap = () => !isDraggable || !wasDragged.get();

  return { camera, drag, isTap };
}
