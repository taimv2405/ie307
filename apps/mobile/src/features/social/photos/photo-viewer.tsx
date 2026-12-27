// Lucian UX/UI Prompt #061 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#061

import { Image } from "expo-image";
import { ChevronLeft, ChevronRight, X } from "lucide-react-native";
import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  useWindowDimensions,
  View,
} from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { toAppLanguage } from "@/lib/i18n";
import { formatDate } from "@/lib/i18n/format-date";
import { useMotionMs } from "@/lib/motion";

import { usePhoto } from "./use-photo";
import type { TimelineItem, TimelineMessage } from "../chat/build-timeline";
import type { Anchor } from "../components/anchored-popover";

const MAX_ZOOM = 4;
const TAP_ZOOM = 2.2;
/** How far, or how fast, a photo is dragged before it goes away. */
const CLOSE_AT = 110;
const CLOSE_SPEED = 900;
const NEXT_AT = 0.2;
const NEXT_SPEED = 550;
const SETTLE = { damping: 26, stiffness: 260 };
const GLIDE = Easing.bezier(0.2, 0.8, 0.2, 1);

type PhotoViewerProps = {
  timeline: TimelineItem[];
  /** The photo that was pressed. */
  message: TimelineMessage;
  /** Where that photo is in the chat; it grows from there. */
  anchor: Anchor;
  getSenderName: (message: TimelineMessage) => string;
  onClose: () => void;
};

export function PhotoViewer({
  timeline,
  message: pressed,
  anchor,
  getSenderName,
  onClose,
}: PhotoViewerProps) {
  const { t, i18n } = useTranslation();
  const ms = useMotionMs();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // Photos that arrive meanwhile must not move the one on the screen.
  const [photos] = useState(() =>
    timeline
      .map(({ message }) => message)
      .filter(({ image }) => image !== null),
  );
  const startIndex = photos.findIndex(({ key }) => key === pressed.key);
  const [index, setIndex] = useState(startIndex);
  const [isZoomed, setIsZoomed] = useState(false);

  const open = useSharedValue(0);
  /** Which photo is in the middle; in between while they move. */
  const place = useSharedValue(startIndex);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const zoom = useSharedValue(1);
  const start = useSharedValue({ x: 0, y: 0, zoom: 1 });

  useEffect(() => {
    open.set(withTiming(1, { duration: ms(380), easing: GLIDE }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only once
  }, []);

  function close() {
    zoom.set(withTiming(1, { duration: ms(240) }));
    open.set(
      withTiming(0, { duration: ms(260), easing: GLIDE }, () => {
        "worklet";
        scheduleOnRN(onClose);
      }),
    );
  }

  function goTo(next: number) {
    if (next < 0 || next >= photos.length) return;
    place.set(withTiming(next, { duration: ms(280), easing: GLIDE }));
    x.set(0);
    y.set(0);
    zoom.set(1);
    setIsZoomed(false);
    setIndex(next);
  }

  function keepInside(value: number, side: number, scale: number) {
    "worklet";
    const room = (side * (scale - 1)) / 2;
    return Math.min(room, Math.max(-room, value));
  }

  function zoomTo(scale: number, toX: number, toY: number) {
    "worklet";
    zoom.set(withSpring(scale, SETTLE));
    x.set(withSpring(keepInside(toX, width, scale), SETTLE));
    y.set(withSpring(keepInside(toY, height, scale), SETTLE));
    scheduleOnRN(setIsZoomed, scale > 1);
  }

  const pan = usePanGesture({
    minDistance: 6,
    onActivate: () => {
      "worklet";
      start.set({ x: x.get(), y: y.get(), zoom: zoom.get() });
    },
    onUpdate: ({ translationX, translationY }) => {
      "worklet";
      const scale = zoom.get();
      if (scale > 1) {
        const from = start.get();
        x.set(keepInside(from.x + translationX, width, scale));
        y.set(keepInside(from.y + translationY, height, scale));
      } else if (Math.abs(translationX) > Math.abs(translationY)) {
        const isEnd =
          translationX > 0 ? index === 0 : index === photos.length - 1;
        place.set(index - (translationX / width) * (isEnd ? 0.3 : 1));
        y.set(0);
      } else {
        y.set(translationY);
        place.set(index);
      }
    },
    onDeactivate: ({ velocityX, velocityY }) => {
      "worklet";
      if (zoom.get() > 1) return;
      const dragged = y.get();
      if (Math.abs(dragged) > 0) {
        if (Math.abs(dragged) > CLOSE_AT || Math.abs(velocityY) > CLOSE_SPEED) {
          scheduleOnRN(close);
        } else {
          y.set(withSpring(0, SETTLE));
        }
        return;
      }
      const moved = place.get() - index;
      const isFar = Math.abs(moved) > NEXT_AT;
      const isFast = Math.abs(velocityX) > NEXT_SPEED && velocityX * moved < 0;
      const next = index + Math.sign(moved);
      if ((isFar || isFast) && next >= 0 && next < photos.length) {
        scheduleOnRN(goTo, next);
      } else {
        place.set(withSpring(index, SETTLE));
      }
    },
  });

  const pinch = usePinchGesture({
    onActivate: () => {
      "worklet";
      start.set({ x: x.get(), y: y.get(), zoom: zoom.get() });
    },
    onUpdate: ({ scale }) => {
      "worklet";
      zoom.set(Math.min(MAX_ZOOM, Math.max(0.8, start.get().zoom * scale)));
    },
    onDeactivate: () => {
      "worklet";
      const scale = zoom.get();
      zoomTo(scale < 1.1 ? 1 : scale, x.get(), y.get());
    },
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    maxDelay: 260,
    onActivate: (event) => {
      "worklet";
      if (zoom.get() > 1) {
        zoomTo(1, 0, 0);
        return;
      }
      zoomTo(
        TAP_ZOOM,
        (width / 2 - event.x) * (TAP_ZOOM - 1),
        (height / 2 - event.y) * (TAP_ZOOM - 1),
      );
    },
  });
  const gestures = useSimultaneousGestures(pan, pinch, doubleTap);

  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "ArrowLeft") goTo(index - 1);
    if (event.key === "ArrowRight") goTo(index + 1);
  });
  useEffect(() => {
    if (Platform.OS !== "web") return;
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const scrimStyle = useAnimatedStyle(() => ({
    opacity:
      open.get() *
      interpolate(
        zoom.get() > 1 ? 0 : Math.abs(y.get()),
        [0, height * 0.6],
        [1, 0.25],
        "clamp",
      ),
  }));
  const chromeStyle = useAnimatedStyle(() => ({
    opacity:
      open.get() *
      interpolate(
        zoom.get() > 1 ? 0 : Math.abs(y.get()),
        [0, CLOSE_AT],
        [1, 0],
        "clamp",
      ),
  }));

  const photo = photos[index];
  const sentAt = formatDate(
    new Date(photo.createdAt),
    toAppLanguage(i18n.resolvedLanguage),
    { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" },
  );
  const around = [index - 1, index, index + 1].filter(
    (at) => at >= 0 && at < photos.length,
  );

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View
          style={[
            {
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: "#07070C",
            },
            scrimStyle,
          ]}
        />
        <GestureDetector gesture={gestures} touchAction="none">
          <View
            testID="photo-viewer"
            role="dialog"
            aria-modal
            aria-label={t("social.chat.photo.viewer")}
            className="flex-1 overflow-hidden"
          >
            {around.map((at) => (
              <Slide
                key={photos[at].key}
                photo={photos[at]}
                at={at}
                isCurrent={at === index}
                anchor={at === index && at === startIndex ? anchor : null}
                motion={{ open, place, x, y, zoom }}
              />
            ))}
          </View>
        </GestureDetector>

        <Animated.View
          style={[
            {
              position: "absolute",
              top: insets.top + 12,
              right: 14,
              left: 14,
              pointerEvents: "box-none",
            },
            chromeStyle,
          ]}
        >
          <View
            pointerEvents="box-none"
            className="flex-row items-center justify-between"
          >
            <Text
              testID="photo-position"
              className={
                photos.length > 1 || isZoomed
                  ? "overflow-hidden rounded-full bg-black/50 px-3 py-1.5 text-[13px] font-extrabold text-white"
                  : "opacity-0"
              }
            >
              {isZoomed
                ? t("social.chat.photo.zoomed")
                : `${index + 1}/${photos.length}`}
            </Text>
            <Pressable
              role="button"
              testID="photo-close"
              aria-label={t("social.chat.photo.close")}
              onPress={close}
              className="h-11 w-11 items-center justify-center rounded-full bg-black/50 active:opacity-70"
            >
              <Icon as={X} size={20} className="text-white" />
            </Pressable>
          </View>
        </Animated.View>

        <Animated.View
          style={[
            {
              position: "absolute",
              right: 18,
              bottom: insets.bottom + 18,
              left: 18,
              pointerEvents: "box-none",
            },
            chromeStyle,
          ]}
        >
          <View
            pointerEvents="box-none"
            className="flex-row items-center justify-between gap-3"
          >
            <View className="min-w-0 shrink self-end rounded-2xl bg-black/50 px-3 py-2">
              <Text
                numberOfLines={1}
                className="text-[15px] font-extrabold text-white"
              >
                {getSenderName(photo)}
              </Text>
              <Text className="text-xs font-semibold text-white/85">
                {sentAt}
              </Text>
            </View>
            {/* Without a touch screen, dragging is easy to miss. */}
            {Platform.OS === "web" && photos.length > 1 && (
              <View className="flex-row gap-2">
                <StepButton
                  icon={ChevronLeft}
                  label={t("social.chat.photo.previous")}
                  disabled={index === 0}
                  onPress={() => goTo(index - 1)}
                />
                <StepButton
                  icon={ChevronRight}
                  label={t("social.chat.photo.next")}
                  disabled={index === photos.length - 1}
                  onPress={() => goTo(index + 1)}
                />
              </View>
            )}
          </View>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

type StepButtonProps = {
  icon: typeof ChevronLeft;
  label: string;
  disabled: boolean;
  onPress: () => void;
};

function StepButton({ icon, label, disabled, onPress }: StepButtonProps) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      disabled={disabled}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full bg-black/50 active:opacity-70 disabled:opacity-40"
    >
      <Icon as={icon} size={22} className="text-white" />
    </Pressable>
  );
}

type SlideProps = {
  photo: TimelineMessage;
  /** Its position in the row of photos. */
  at: number;
  isCurrent: boolean;
  /** Where it opens from and closes to. */
  anchor: Anchor | null;
  motion: Record<"open" | "place" | "x" | "y" | "zoom", SharedValue<number>>;
};

function Slide({ photo, at, isCurrent, anchor, motion }: SlideProps) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  const { uri, isError } = usePhoto(photo);
  const { open, place, x, y, zoom } = motion;

  const image = photo.image ?? { width: 1, height: 1 };
  const fit = Math.min(width / image.width, height / image.height);
  const from = anchor
    ? {
        x: anchor.x + anchor.width / 2 - width / 2,
        y: anchor.y + anchor.height / 2 - height / 2,
        scale: anchor.width / (image.width * fit),
      }
    : { x: 0, y: 0, scale: 0.6 };

  const style = useAnimatedStyle(() => {
    const away = 1 - open.get();
    const left = (at - place.get()) * width;
    if (!isCurrent) {
      return {
        opacity: open.get(),
        transform: [{ translateX: left }],
      };
    }
    return {
      opacity: anchor ? 1 : open.get(),
      transform: [
        { translateX: left + x.get() * open.get() + away * from.x },
        { translateY: y.get() * open.get() + away * from.y },
        { scale: zoom.get() * (1 + away * (from.scale - 1)) },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        // Browsers would otherwise drag the picture itself.
        { position: "absolute", width, height, pointerEvents: "none" },
        style,
      ]}
    >
      {uri ? (
        <Image
          source={uri}
          style={{ width: "100%", height: "100%" }}
          contentFit="contain"
          accessibilityLabel={t("social.chat.photo.preview")}
        />
      ) : (
        <View className="flex-1 items-center justify-center px-8">
          {isError ? (
            <Text className="text-center text-sm font-bold text-white">
              {t("social.chat.photo.unavailable")}
            </Text>
          ) : (
            <ActivityIndicator color="#ffffff" />
          )}
        </View>
      )}
    </Animated.View>
  );
}
