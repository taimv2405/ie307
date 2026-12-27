import { Image } from "expo-image";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import { Platform, Pressable, StyleSheet } from "react-native";
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";

import { LUCIAN_EASE, LUCIAN_SPRING, useMotionMs } from "@/lib/motion";

import { KEEPS_FIELD_FOCUSED } from "../keeps-field-focused";
import { Book, Glasses, ReadingEye } from "./book-and-glasses";
import { DizzySpell } from "./dizzy-spell";
import { move, place, RIGHT, SCALE, TOP } from "./dragon-grid";
import { type DragonMood, FLIGHT_MS, TAKE_OFF_MS } from "./dragon-mood";
import { DragonTail } from "./dragon-tail";
import { flightPath } from "./flight-path";
import { FlyingDragon } from "./flying-dragon";
import { ACTS, follow, type IdleAct } from "./idle-acts";
import { StarFountain } from "./star-fountain";
import { useBoop } from "./use-boop";
import { type IdleMoves, useIdleMoves, useMovesOf } from "./use-idle-moves";

/** How much room the head needs above the card. */
export const DRAGON_ROOM = 56;
export const TAIL_ROOM = 8;

/** On the web a press shorter than 50 ms would not count, and pats are quick. */
const PRESSES_AT_ONCE = Platform.OS === "web" && { delayPressIn: 0 };

/** Their paws are AT_REST while it is watching. */
const ARMS = [
  {
    name: "far",
    source: require("../../../../assets/images/dragon-arm-far.png"),
    box: place(-260, -190, 180, 300),
    // Where the paw is at rest, for the arm to turn around it.
    paw: "57.8% 107%",
    delay: 50,
    moods: {
      watching: move(-8, 255),
      flying: move(-8, 255),
      hiding: move(0, 0),
      peeking: move(-8, 10),
    },
  },
  {
    name: "near",
    source: require("../../../../assets/images/dragon-arm-near.png"),
    box: place(-140, -190, 220, 300),
    paw: "44.5% 107.7%",
    delay: 0,
    moods: {
      watching: move(30, 255),
      flying: move(30, 255),
      hiding: move(0, 0),
      peeking: move(58, 54),
    },
  },
] as const;

const rise = {
  from: { transform: [{ translateY: 420 * SCALE }] },
  to: { transform: [{ translateY: 0 }] },
};
const grab = {
  from: { opacity: 0, transform: [{ translateY: 6 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};

type PeekingDragonProps = {
  mood: DragonMood;
  /** How far the head is moved, for bumping the language button above it. */
  jump: SharedValue<number>;
  /** For a while after too many of those bumps, and of pats. */
  dizzy: boolean;
  /** How much of that while is over, from 0 to 1. */
  spell: SharedValue<number>;
  onPat: () => void;
  /** What it does out of boredom. */
  idle: IdleAct | null;
  /** How much sooner than on a first visit it comes up, in ms. */
  sooner?: number;
  /** Moves the dragon and the card together. */
  style?: ComponentProps<typeof Animated.View>["style"];
  /** The card. It can be swapped for another while the dragon stays. */
  children: ReactNode;
};

/** Looks over the top edge of a card, with its tail out at the bottom. */
export function PeekingDragon({
  mood,
  jump,
  dizzy,
  spell,
  onPat,
  idle,
  sooner = 0,
  style,
  children,
}: PeekingDragonProps) {
  // Too dizzy to hold its hands up, and too dizzy to read a password.
  const pose = dizzy ? "watching" : mood;
  const flying = mood === "flying";
  const moves = useIdleMoves(idle);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const path = flying
    ? flightPath(box.width, box.height - DRAGON_ROOM - TAIL_ROOM)
    : null;
  const flight = useSharedValue(0);
  useEffect(() => {
    if (!flying) return;
    flight.set(
      withDelay(
        TAKE_OFF_MS,
        withTiming(1, {
          duration: FLIGHT_MS,
          easing: Easing.bezier(0.45, 0, 0.75, 0.9),
        }),
      ),
    );
    return () => flight.set(0);
  }, [flying, flight]);
  return (
    <Animated.View
      onLayout={(event) => setBox(event.nativeEvent.layout)}
      style={[styles.cardBox, style]}
    >
      {/* The card hides the rest of it. */}
      <DragonTail cardBottom={TAIL_ROOM} flight={flight} sooner={sooner} />
      <Head
        mood={pose}
        jump={jump}
        dizzy={dizzy}
        spell={spell}
        onPat={onPat}
        moves={moves}
        sooner={sooner}
        flight={flight}
      />
      {path && (
        <FlyingDragon path={path} flight={flight} cardTop={DRAGON_ROOM} />
      )}
      {children}
      <Paws mood={pose} moves={moves} flight={flight} />
      <DragonTail
        cardBottom={TAIL_ROOM}
        flight={flight}
        sooner={sooner}
        inFront
      />
      {path && (
        <FlyingDragon
          path={path}
          flight={flight}
          cardTop={DRAGON_ROOM}
          inFront
        />
      )}
    </Animated.View>
  );
}

function Head({
  mood,
  jump,
  dizzy,
  spell,
  onPat,
  moves,
  sooner,
  flight,
}: Pick<PeekingDragonProps, "mood" | "jump" | "dizzy" | "spell" | "onPat"> & {
  moves: IdleMoves;
  sooner: number;
  flight: SharedValue<number>;
}) {
  const ms = useMotionMs();
  const jumpStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: jump.value }],
  }));
  // The one that flies is another one, and looks the same at first.
  const awayStyle = useAnimatedStyle(() => ({
    opacity: flight.value > 0 ? 0 : 1,
  }));
  const { act, ms: actMs, amount } = moves;
  const leanStyle = useAnimatedStyle(() => {
    const turn = follow(ACTS[act.value].head, actMs.value) * amount.value;
    return { transform: [{ rotate: `${turn}deg` }] };
  });
  const { nodStyle, shut, burst, boop } = useBoop();
  const shutEyeStyle = useAnimatedStyle(() => ({
    opacity: Math.max(
      shut.value,
      follow(ACTS[act.value].shut, actMs.value) * amount.value,
    ),
  }));
  return (
    <Animated.View pointerEvents="box-none" style={[styles.stage, jumpStyle]}>
      <Animated.View pointerEvents="none" style={[styles.nodding, nodStyle]}>
        <Animated.View
          style={[
            place(-300, -330, 580, 420),
            {
              animationName: rise,
              animationDuration: ms(620),
              animationDelay: ms(380 - sooner),
              animationTimingFunction: LUCIAN_SPRING,
              animationFillMode: "backwards",
            },
          ]}
        >
          <Animated.View style={[styles.picture, awayStyle]}>
            <DizzySpell dizzy={dizzy} spell={spell}>
              <Animated.View style={[styles.leaning, leanStyle]}>
                <Picture
                  source={require("../../../../assets/images/dragon-peek.png")}
                />
                <ReadingEye moves={moves} />
                <Animated.View
                  style={[place(-112, -158, 74, 74), shutEyeStyle]}
                >
                  <Svg width="100%" height="100%" viewBox="-32 -32 64 64">
                    <Circle r={32} fill="#fff" />
                    <Path
                      d="M-22 0H22"
                      fill="none"
                      stroke="#172940"
                      strokeWidth={8}
                      strokeLinecap="round"
                    />
                  </Svg>
                </Animated.View>
                <Glasses moves={moves} />
              </Animated.View>
            </DizzySpell>
          </Animated.View>
        </Animated.View>
        <Book moves={moves} />
        {ARMS.map((arm) => (
          <Arm key={arm.name} arm={arm} mood={mood} moves={moves} />
        ))}
      </Animated.View>
      <StarFountain burst={burst} />
      {/* Only a bit of fun, so screen readers and the Tab key skip it. */}
      <Pressable
        {...KEEPS_FIELD_FOCUSED}
        {...PRESSES_AT_ONCE}
        testID="dragon-head"
        accessible={false}
        aria-hidden
        tabIndex={-1}
        disabled={mood === "flying"}
        onPressIn={() => {
          // It has had enough already.
          if (dizzy) return;
          boop();
          onPat();
        }}
        style={place(-240, -235, 430, 235)}
      />
    </Animated.View>
  );
}

type HandsProps = { mood: DragonMood; moves: IdleMoves };

function Arm({
  arm,
  mood,
  moves,
}: HandsProps & { arm: (typeof ARMS)[number] }) {
  const ms = useMotionMs();
  const idleStyle = useMovesOf(arm.name, moves);
  const resting = mood === "watching" || mood === "flying";
  return (
    <Animated.View style={[arm.box, { transformOrigin: arm.paw }, idleStyle]}>
      <Animated.View
        style={[
          styles.picture,
          arm.moods[mood],
          {
            transitionProperty: "transform",
            transitionDuration: ms(resting ? 240 : 380),
            // Moving between the two fields should not make it wave.
            transitionDelay: ms(
              mood === "watching" ? 120 : resting ? 0 : arm.delay,
            ),
            transitionTimingFunction: resting ? LUCIAN_EASE : LUCIAN_SPRING,
          },
        ]}
      >
        <Picture source={arm.source} />
      </Animated.View>
    </Animated.View>
  );
}

/** On the edge of the card, whenever the arms are down. */
function Paws({
  mood,
  moves,
  flight,
}: HandsProps & { flight: SharedValue<number> }) {
  const ms = useMotionMs();
  const awayStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - flight.value * 30),
  }));
  const resting = mood === "watching" || mood === "flying";
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.stage, styles.overCard, awayStyle]}
    >
      <Animated.View
        style={[
          styles.picture,
          {
            animationName: grab,
            animationDuration: ms(220),
            animationDelay: ms(220),
            animationTimingFunction: LUCIAN_EASE,
            animationFillMode: "backwards",
          },
        ]}
      >
        <Animated.View
          style={[
            styles.picture,
            {
              opacity: resting ? 1 : 0,
              transitionProperty: "opacity",
              transitionDuration: ms(110),
              transitionDelay: ms(resting ? 300 : 0),
              transitionTimingFunction: LUCIAN_EASE,
            },
          ]}
        >
          {ARMS.map((arm) => (
            <Paw key={arm.name} name={arm.name} moves={moves} />
          ))}
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

function Paw({
  name,
  moves: { act, ms, amount },
}: {
  name: "far" | "near";
  moves: IdleMoves;
}) {
  const style = useAnimatedStyle(() => {
    // When it is interrupted, the arm has to come down first.
    const gone =
      follow(ACTS[act.value][name].gone, ms.value) *
      Math.min(1, amount.value * 6);
    return {
      opacity: 1 - gone,
      transform: [{ translateY: -22 * SCALE * gone }],
    };
  });
  return (
    <Animated.View
      style={[place(name === "far" ? -244 : 36, -36, 96, 84), style]}
    >
      <Picture source={require("../../../../assets/images/dragon-paw.png")} />
    </Animated.View>
  );
}

function Picture({ source }: { source: number }) {
  return (
    <Image
      source={source}
      style={styles.picture}
      accessible={false}
      aria-hidden
    />
  );
}

const styles = StyleSheet.create({
  cardBox: {
    width: "100%",
    maxWidth: 360,
    // Padding, so that a press on the head is still inside of this.
    paddingTop: DRAGON_ROOM,
    paddingBottom: TAIL_ROOM,
  },
  stage: {
    position: "absolute",
    top: DRAGON_ROOM + TOP * SCALE,
    right: RIGHT,
    width: 580 * SCALE,
    height: 420 * SCALE,
  },
  // Around the point where the neck goes behind the card.
  nodding: { width: "100%", height: "100%", transformOrigin: "71% 79%" },
  leaning: { width: "100%", height: "100%", transformOrigin: "71% 79%" },
  // Android stacks by elevation, and the card has 8.
  overCard: { elevation: 9 },
  picture: { width: "100%", height: "100%" },
});
