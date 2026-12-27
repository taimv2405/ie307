// Lucian UX/UI Prompt #381 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#381

import { type CountryCode, COUNTRIES, type MatchPlace } from "@ie307/contracts";
import { useIsFocused, useTheme } from "expo-router/react-navigation";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type ColorValue,
  type GestureResponderEvent,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cubicBezier,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, G, Line, Path } from "react-native-svg";

import { Text } from "@/components/ui/text";
import { type AppLanguage, toAppLanguage } from "@/lib/i18n";
import { getCity, getCityDistanceKm, getCityName } from "@/lib/location/cities";
import { useMotionMs } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { drawMap, getCountryNear } from "./land";
import { type CountryPin, placeOnGlobe, placeOnMap } from "./pins";
import {
  type Camera,
  getMapOpacity,
  MAP_BLEED,
  type Point,
  project,
} from "./projection";
import { FLIGHT_MS, useWorldCamera } from "./use-world-camera";
import {
  getGlobeCamera,
  getGlobeRadius,
  getPairView,
  getPlaceView,
  getStage,
  type MapView,
  type Stage,
} from "./views";
import { WORLD_COLORS } from "./world-colors";
import { FlowLine, getLineTop } from "./world-flow";
import { WorldGlobe } from "./world-globe";
import { At, AvatarPin, centered, type WorldPerson } from "./world-pin";

export type MatchState = "idle" | "searching" | "offer" | "matched";

type Friend = WorldPerson & { id: number; isOnline: boolean };

const PERSON_SIZE = 42;
const MY_SIZE = 46;
const PAIR_SIZE = 66;
/** Two learners in the same city still stand next to each other. */
const PAIR_APART = 136;
const DOT_GAP = 6.6;

const POP = cubicBezier(0.3, 1.5, 0.5, 1);
const popIn = {
  from: { opacity: 0, transform: [{ scale: 0.4 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};
const fadeIn = { from: { opacity: 0 }, to: { opacity: 1 } };
const WAVE_SIZE = 230;
const WAVE_MS = 3000;
const WAVE_DELAYS = [0, WAVE_MS / 3, (WAVE_MS * 2) / 3];
const wave = {
  from: { opacity: 0.32, transform: [{ scale: MY_SIZE / WAVE_SIZE }] },
  to: { opacity: 0, transform: [{ scale: 1 }] },
};

type MatchWorldProps = {
  state: MatchState;
  me: WorldPerson;
  friends: readonly Friend[];
  /** The friends one could be matched with now, or null while unknown. */
  fitIds: readonly number[] | null;
  /** Whoever was offered or matched. */
  partner: WorldPerson | null;
  place: MatchPlace;
  /** Says which country of the globe was tapped, if any. */
  onPress: (country: CountryCode | null) => void;
};

/** A globe with one's friends; it flies to wherever the learner looks. */
export function MatchWorld(props: MatchWorldProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { top } = useSafeAreaInsets();

  return (
    <View
      testID="match-world"
      className="w-full flex-1 overflow-hidden"
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
    >
      {size.width > 0 && size.height > 0 && (
        <World {...props} stage={getStage(size, top)} />
      )}
    </View>
  );
}

function World({
  state,
  me,
  friends,
  fitIds,
  partner,
  place,
  stage,
  onPress,
}: MatchWorldProps & { stage: Stage }) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const { colors: theme, dark } = useTheme();
  const colors = WORLD_COLORS[dark ? "dark" : "light"];
  const isFocused = useIsFocused();
  const isPaired =
    (state === "matched" || state === "offer") && partner !== null;

  // Whoever fits stands in front of the others at the same place.
  const fits = (id: number) => fitIds?.includes(id) ?? true;
  const shown = [...friends].sort(
    (a, b) =>
      Number(fits(b.id)) - Number(fits(a.id)) ||
      Number(b.isOnline) - Number(a.isOnline),
  );

  const cities = friends.flatMap(({ city }) => (city ? [city] : []));
  const placeView = getPlaceView(place, me.city, cities, stage);
  const pairView =
    isPaired && me.city && partner.city
      ? getPairView(me.city, partner.city, stage)
      : null;
  const view = pairView ?? placeView;
  const home = getGlobeCamera(
    stage,
    [...(me.city ? [me.city] : []), ...cities].map(getCity),
  );

  const isSearching = state === "searching";
  // While searching, the learner is in the middle of it.
  const globe =
    isSearching && me.city ? getGlobeCamera(stage, [getCity(me.city)]) : home;

  const { camera, drag, isTap } = useWorldCamera({
    goal: view?.camera ?? globe,
    // The globe turns to the friends once it is known where they are.
    goalKey:
      view?.key ??
      `globe:${stage.width}x${stage.height}:${friends.length > 0}:${isSearching}`,
    canDrag: view === null && state === "idle",
    isActive: isFocused,
    globeRadius: getGlobeRadius(stage),
    width: stage.width,
  });

  // The last map stays until the camera is far enough away from it.
  const [views, setViews] = useState<{
    now: MapView | null;
    before: MapView | null;
  }>({ now: view, before: null });
  if (views.now?.key !== view?.key) {
    setViews({ now: view, before: views.now });
  }
  const maps = [views.before, view].filter((item) => item !== null);

  const myLabel = t("social.match.map.me");
  const canPick = view === null && state === "idle";

  function press(country: CountryCode | null) {
    if (isTap()) onPress(country);
  }

  function pressAt({ nativeEvent }: GestureResponderEvent) {
    const { x, y } = getTapPoint(nativeEvent);
    press(
      canPick
        ? getCountryNear(camera.get(), {
            x: x - stage.width / 2,
            y: y - stage.middle,
          })
        : null,
    );
  }

  return (
    <GestureDetector gesture={drag}>
      <View style={StyleSheet.absoluteFill}>
        <WorldGlobe
          camera={camera}
          stage={stage}
          map={view?.camera ?? null}
          colors={colors}
        />
        {/* The pins and the filters do the same for screen readers. */}
        <Pressable
          testID="match-world-surface"
          accessible={false}
          aria-hidden
          focusable={false}
          onPress={pressAt}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[styles.middle, { left: stage.width / 2, top: stage.middle }]}
        >
          {maps.map((map) => (
            <MapLayer
              key={map.key}
              view={map}
              next={map === view ? null : (view?.camera ?? null)}
              camera={camera}
              stage={stage}
            >
              <MapDots view={map} stage={stage} colors={colors} />
              {!isPaired && map === view && (
                <MapPins
                  view={map}
                  stage={stage}
                  me={me}
                  myLabel={myLabel}
                  friends={shown}
                  fits={fits}
                  isSearching={isSearching && isFocused}
                  language={language}
                  color={theme.primary}
                />
              )}
            </MapLayer>
          ))}

          <GlobePins
            camera={camera}
            stage={stage}
            home={home}
            map={view?.camera ?? null}
            isFaded={isPaired}
            isSearching={isSearching && isFocused}
            canPick={state === "idle"}
            me={me}
            myLabel={myLabel}
            friends={shown}
            fits={fits}
            language={language}
            onPick={press}
          />

          {isPaired && (
            <Pair
              // Someone else pops in anew.
              key={partner.name}
              me={me}
              partner={partner}
              view={pairView}
              camera={camera}
              isMatched={state === "matched"}
              myLabel={myLabel}
              stage={stage}
              language={language}
            />
          )}
        </View>
      </View>
    </GestureDetector>
  );
}

/** Measured from the corner of what was tapped, which browsers call offset. */
function getTapPoint(
  event: GestureResponderEvent["nativeEvent"] & {
    offsetX?: number;
    offsetY?: number;
  },
): Point {
  return {
    x: event.offsetX ?? event.locationX,
    y: event.offsetY ?? event.locationY,
  };
}

type MapLayerProps = {
  view: MapView;
  /** The map that takes over, so that never two of them show at once. */
  next: Camera | null;
  camera: SharedValue<Camera>;
  stage: Stage;
  children: React.ReactNode;
};

/** A map that is drawn once, then moved and scaled to follow the camera. */
function MapLayer({ view, next, camera, stage, children }: MapLayerProps) {
  const target = view.camera;
  const { width } = stage;
  const style = useAnimatedStyle(() => {
    const now = camera.get();
    const { x, y } = project(now, target);
    return {
      opacity:
        getMapOpacity(now, target, width) *
        (next ? 1 - getMapOpacity(now, next, width) : 1),
      transform: [
        { translateX: x },
        { translateY: y },
        { scale: now.radius / target.radius },
      ],
    };
  });

  return (
    <Animated.View
      aria-hidden
      pointerEvents="none"
      style={[styles.point, style]}
    >
      {children}
    </Animated.View>
  );
}

const getMapSize = ({ width, height }: Stage) => ({
  width: width * MAP_BLEED,
  height: height * MAP_BLEED,
});

/** Covers the whole stage, with 0 0 in the middle of the world. */
function MapSvg({
  stage,
  children,
}: {
  stage: Stage;
  children: React.ReactNode;
}) {
  const { width, height } = getMapSize(stage);
  return (
    <Svg
      width={width}
      height={height}
      viewBox={`${-width / 2} ${-height / 2} ${width} ${height}`}
      style={{ position: "absolute", left: -width / 2, top: -height / 2 }}
    >
      {children}
    </Svg>
  );
}

type MapDotsProps = {
  view: MapView;
  stage: Stage;
  colors: (typeof WORLD_COLORS)["light"];
};

function MapDots({ view, stage, colors }: MapDotsProps) {
  const { camera, highlight } = view;
  const { land, country } = useMemo(
    () => drawMap(camera, getMapSize(stage), { gap: DOT_GAP, highlight }),
    // The key says it all; the camera is a new object each time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view.key],
  );

  return (
    <MapSvg stage={stage}>
      <Path
        d={land}
        fill="none"
        stroke={colors.land}
        strokeOpacity={highlight ? 0.6 : 1}
        strokeWidth={4.2}
        strokeLinecap="round"
      />
      <Path
        d={country}
        fill="none"
        stroke={colors.country}
        strokeWidth={4.8}
        strokeLinecap="round"
      />
    </MapSvg>
  );
}

function getPlaceNames(cities: readonly string[]) {
  const [first, second, ...rest] = cities;
  if (rest.length > 0) return `${first} +${rest.length + 1}`;
  return second ? `${first}, ${second}` : (first ?? "");
}

type MapPinsProps = {
  view: MapView;
  stage: Stage;
  me: WorldPerson;
  myLabel: string;
  friends: readonly Friend[];
  fits: (id: number) => boolean;
  isSearching: boolean;
  language: AppLanguage;
  color: ColorValue;
};

function MapPins({
  view,
  stage,
  me,
  myLabel,
  friends,
  fits,
  isSearching,
  language,
  color,
}: MapPinsProps) {
  const { colors: theme } = useTheme();
  const placed = placeOnMap(friends, fits, view.camera, stage, me.city);

  return (
    <>
      <MapSvg stage={stage}>
        {placed.pins.map(({ key, anchor, spot }) => {
          const isMoved =
            Math.hypot(spot.x - anchor.x, spot.y - anchor.y) > PERSON_SIZE / 2;
          return (
            isMoved && (
              <G key={key}>
                <Line
                  x1={anchor.x}
                  y1={anchor.y}
                  x2={spot.x}
                  y2={spot.y}
                  stroke={color}
                  strokeWidth={2}
                />
                <Circle
                  cx={anchor.x}
                  cy={anchor.y}
                  r={4}
                  fill={color}
                  stroke={theme.card}
                  strokeWidth={2}
                />
              </G>
            )
          );
        })}
      </MapSvg>
      {isSearching && (
        <At {...(placed.me ?? { x: 0, y: 0 })}>
          <Waves />
        </At>
      )}
      {placed.me && (
        <At {...placed.me}>
          <Halo />
          <AvatarPin person={me} size={MY_SIZE} label={myLabel} tone="mine" />
        </At>
      )}
      {placed.pins.map((pin) => (
        <At key={pin.key} {...pin.spot}>
          <AvatarPin
            person={pin.people[0]!}
            size={PERSON_SIZE}
            label={getPlaceNames(
              pin.cities.map((city) => getCityName(city, language).name),
            )}
            more={pin.people.length - 1}
            isFaded={!fits(pin.people[0]!.id)}
            isOnline={pin.people[0]!.isOnline}
          />
        </At>
      ))}
    </>
  );
}

function Halo() {
  return (
    <View
      className="absolute rounded-full bg-primary/15"
      style={centered(MY_SIZE * 1.8)}
    />
  );
}

/** Spreads from where the search starts. Nothing is drawn again for it. */
function Waves() {
  const reducedMotion = useReducedMotion();
  if (reducedMotion) return null;

  return WAVE_DELAYS.map((delay) => (
    <Animated.View
      key={delay}
      pointerEvents="none"
      style={[
        centered(WAVE_SIZE),
        {
          opacity: 0,
          animationName: wave,
          animationDuration: WAVE_MS,
          animationDelay: delay,
          animationTimingFunction: "ease-out",
          animationIterationCount: "infinite",
        },
      ]}
    >
      <View className="flex-1 rounded-full bg-primary" />
    </Animated.View>
  ));
}

type GlobePinsProps = {
  camera: SharedValue<Camera>;
  stage: Stage;
  home: Camera;
  map: Camera | null;
  isFaded: boolean;
  isSearching: boolean;
  canPick: boolean;
  me: WorldPerson;
  myLabel: string;
  friends: readonly Friend[];
  fits: (id: number) => boolean;
  language: AppLanguage;
  onPick: (country: CountryCode) => void;
};

function GlobePins({
  camera,
  stage,
  home,
  map,
  isFaded,
  isSearching,
  canPick,
  me,
  myLabel,
  friends,
  fits,
  language,
  onPick,
}: GlobePinsProps) {
  const { t } = useTranslation();
  const ms = useMotionMs();
  const pins = placeOnGlobe(friends, home, stage, me.city);
  const isOpen = map === null;

  return (
    <Animated.View
      pointerEvents={isOpen && canPick ? "box-none" : "none"}
      aria-hidden={!isOpen}
      style={[
        styles.point,
        {
          opacity: isFaded ? 0 : 1,
          transitionProperty: "opacity",
          transitionDuration: ms(250),
        },
      ]}
    >
      {isSearching &&
        (me.city ? (
          <GlobePin
            camera={camera}
            map={map}
            stage={stage}
            place={getCity(me.city)}
            isBehind
          >
            <Waves />
          </GlobePin>
        ) : (
          isOpen && <Waves />
        ))}
      {me.city && (
        <GlobePin
          camera={camera}
          map={map}
          stage={stage}
          place={getCity(me.city)}
        >
          <View pointerEvents="none">
            <Halo />
            <AvatarPin person={me} size={MY_SIZE} label={myLabel} tone="mine" />
          </View>
        </GlobePin>
      )}
      {pins.map((pin) => (
        <GlobePin
          key={pin.country}
          camera={camera}
          map={map}
          stage={stage}
          place={pin.place}
          shift={pin.shift}
          canPress={isOpen && canPick}
        >
          <CountryButton
            pin={pin}
            isFaded={!fits(pin.people[0]!.id)}
            label={t("social.match.map.country", {
              country: COUNTRIES[pin.country][language],
              count: pin.people.length,
            })}
            disabled={!isOpen || !canPick}
            onPress={() => onPick(pin.country)}
          />
        </GlobePin>
      ))}
    </Animated.View>
  );
}

type CountryButtonProps = {
  pin: CountryPin<Friend>;
  label: string;
  isFaded: boolean;
  disabled: boolean;
  onPress: () => void;
};

function CountryButton({
  pin,
  label,
  isFaded,
  disabled,
  onPress,
}: CountryButtonProps) {
  return (
    <Pressable
      role="button"
      testID={`match-country-${pin.country}`}
      aria-label={label}
      disabled={disabled}
      onPress={onPress}
      className={cn(
        "absolute -left-9 -top-7 h-[72px] w-[72px] items-center rounded-2xl active:opacity-75",
        Platform.select({
          web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        }),
      )}
    >
      {/* On the web, what is in a disabled button would still catch taps. */}
      <View
        pointerEvents="none"
        style={{ position: "absolute", left: 36, top: 28 }}
      >
        <AvatarPin
          person={pin.people[0]!}
          size={PERSON_SIZE}
          label={label}
          isFaded={isFaded}
          isOnline={pin.people[0]!.isOnline}
        />
      </View>
    </Pressable>
  );
}

type GlobePinProps = {
  camera: SharedValue<Camera>;
  map: Camera | null;
  stage: Stage;
  place: { lat: number; lon: number };
  shift?: Point;
  /** Otherwise it leaves the tap to what is behind it. */
  canPress?: boolean;
  /** Below all other pins, wherever they are. */
  isBehind?: boolean;
  children: React.ReactNode;
};

/** Follows a place on the globe, and goes away with it around the edge. */
function GlobePin({
  camera,
  map,
  stage: { width },
  place: { lat, lon },
  shift: { x: shiftX, y: shiftY } = { x: 0, y: 0 },
  canPress = false,
  isBehind = false,
  children,
}: GlobePinProps) {
  const style = useAnimatedStyle(() => {
    const now = camera.get();
    const { x, y, depth } = project(now, { lat, lon });
    const front = Math.min(1, Math.max(0, (depth - 0.05) / 0.3));
    const opacity = map ? front * (1 - getMapOpacity(now, map, width)) : front;
    return {
      opacity,
      // Out of the way of the pins in front.
      display: opacity < 0.02 ? "none" : "flex",
      zIndex: isBehind ? 0 : Math.round(depth * 100),
      transform: [
        { translateX: x + shiftX },
        { translateY: y + shiftY },
        { scale: 0.6 + 0.4 * front },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents={canPress ? "box-none" : "none"}
      style={[styles.point, style]}
    >
      {children}
    </Animated.View>
  );
}

type PairProps = {
  me: WorldPerson;
  partner: WorldPerson;
  /** The map they are on, or null when someone hides where they live. */
  view: MapView | null;
  camera: SharedValue<Camera>;
  isMatched: boolean;
  myLabel: string;
  stage: Stage;
  language: AppLanguage;
};

/** The two learners, each in their city, with a line between them. */
function Pair({
  me,
  partner,
  view,
  camera,
  isMatched,
  myLabel,
  stage,
  language,
}: PairProps) {
  const { t } = useTranslation();
  const { colors: theme } = useTheme();
  const ms = useMotionMs();
  const [mine, theirs] = getPairSpots(me, partner, view);
  const top = getLineTop(mine, theirs);
  const color = isMatched ? "#0F9D6B" : "#E07B00";
  const km =
    me.city && partner.city && me.city !== partner.city
      ? getCityDistanceKm(me.city, partner.city)
      : null;

  return (
    <View aria-hidden pointerEvents="none" style={styles.point}>
      <Animated.View
        style={{
          animationName: fadeIn,
          animationDuration: ms(300),
          // The line waits until the camera is there.
          animationDelay: ms(FLIGHT_MS * 0.85),
          animationFillMode: "both",
        }}
      >
        <MapSvg stage={stage}>
          <FlowLine from={mine} to={theirs} color={color} casing={theme.card} />
        </MapSvg>
        {km !== null && (
          <At {...top}>
            <View className="absolute -left-20 -top-4 w-40 items-center">
              <View className="rounded-full bg-foreground px-3 py-1">
                <Text className="text-[13px] font-black text-background">
                  {t("social.match.map.km", {
                    km: km.toLocaleString(language),
                  })}
                </Text>
              </View>
            </View>
          </At>
        )}
      </Animated.View>
      {[
        { person: me, spot: mine, tone: "mine" as const, delay: 0 },
        {
          person: partner,
          spot: theirs,
          tone: isMatched ? ("found" as const) : ("offered" as const),
          delay: 120,
        },
      ].map(({ person, spot, tone, delay }) => {
        const key = tone === "mine" ? "me" : "partner";
        const pin = (
          <Animated.View
            style={{
              animationName: popIn,
              animationDuration: ms(420),
              animationDelay: ms(delay),
              animationTimingFunction: POP,
              animationFillMode: "both",
            }}
          >
            <AvatarPin
              person={person}
              size={PAIR_SIZE}
              label={
                person.city
                  ? getCityName(person.city, language).name
                  : tone === "mine"
                    ? myLabel
                    : null
              }
              tone={tone}
              animated
            />
          </Animated.View>
        );
        if (!view || !person.city) {
          return (
            <At key={key} {...spot}>
              {pin}
            </At>
          );
        }
        const place = getCity(person.city);
        const { x, y } = project(view.camera, place);
        return (
          <GlobePin
            key={key}
            camera={camera}
            map={null}
            stage={stage}
            place={place}
            shift={{ x: spot.x - x, y: spot.y - y }}
          >
            {pin}
          </GlobePin>
        );
      })}
    </View>
  );
}

function getPairSpots(
  me: WorldPerson,
  partner: WorldPerson,
  view: MapView | null,
): [Point, Point] {
  const half = PAIR_APART / 2;
  if (!view || !me.city || !partner.city) {
    return [
      { x: -half, y: 0 },
      { x: half, y: 0 },
    ];
  }
  const mine = project(view.camera, getCity(me.city));
  const theirs = project(view.camera, getCity(partner.city));
  if (Math.hypot(theirs.x - mine.x, theirs.y - mine.y) >= PAIR_APART) {
    return [mine, theirs];
  }
  const middle = { x: (mine.x + theirs.x) / 2, y: (mine.y + theirs.y) / 2 };
  const side = mine.x <= theirs.x ? half : -half;
  return [
    { x: middle.x - side, y: middle.y },
    { x: middle.x + side, y: middle.y },
  ];
}

const styles = StyleSheet.create({
  middle: { position: "absolute", width: 0, height: 0 },
  point: { position: "absolute", left: 0, top: 0, width: 0, height: 0 },
});
