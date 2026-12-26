import { BRIDGE_SPANS, type ClimbBridge } from "@ie307/contracts";
import { UserPlus } from "lucide-react-native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { Path } from "react-native-svg";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";
import { useAuthUser } from "@/lib/auth";

import { SceneFrame, type SceneTitle } from "./scene-frame";
import { Magpie, makeDots, MilkyWay, Sparkle } from "../map/shapes";

const HEIGHT = 424;
const SKY = ["#0f1740", "#2c3a86", "#7d67b4"];
const MINE = "#5aa9ff";
const THEIRS = "#ff9ec0";

const CENTER = { x: 195, y: 372 };
const RADIUS = { x: 152, y: 88 };
const THICKNESS = 16;

/** A point of the arch, from the left shore at 0 to the right one at 1. */
function getArchPoint(part: number, inside = 0) {
  const angle = Math.PI * (1 - part);
  const x = RADIUS.x * Math.cos(angle);
  const y = RADIUS.y * Math.sin(angle);
  const across = Math.hypot(x / RADIUS.x ** 2, y / RADIUS.y ** 2);
  return {
    x: CENTER.x + x - (x / RADIUS.x ** 2 / across) * inside,
    y: CENTER.y - y + (y / RADIUS.y ** 2 / across) * inside,
  };
}

function getSpanPath(index: number) {
  const gap = 0.012;
  const from = index / BRIDGE_SPANS + gap;
  const to = (index + 1) / BRIDGE_SPANS - gap;
  const steps = [0, 0.25, 0.5, 0.75, 1].map(
    (step) => from + (to - from) * step,
  );
  const at = (part: number, inside: number) => {
    const { x, y } = getArchPoint(part, inside);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  return `M${steps.map((part) => at(part, 0)).join("L")}L${[...steps]
    .reverse()
    .map((part) => at(part, THICKNESS))
    .join("L")}Z`;
}

type BridgeSceneProps = SceneTitle & {
  bridge: ClimbBridge | null;
  /** Missing until the learner is at the river. */
  onPick?: () => void;
  onOpenPartner: () => void;
  /** Hangs from the top of the picture. */
  children: ReactNode;
};

/** The bridge of magpies, built from both shores of the Milky Way. */
export function BridgeScene({
  bridge,
  onPick,
  onOpenPartner,
  children,
  ...title
}: BridgeSceneProps) {
  const { t } = useTranslation();
  const user = useAuthUser();
  const mine = bridge?.mine ?? 0;
  const theirs = bridge?.theirs ?? 0;
  const myEnd = getArchPoint(Math.max(0.03, (mine - 0.5) / BRIDGE_SPANS));
  const theirEnd = getArchPoint(
    1 - Math.max(0.03, (theirs - 0.5) / BRIDGE_SPANS),
  );

  function getColor(index: number) {
    if (index < mine) return MINE;
    return index >= BRIDGE_SPANS - theirs ? THEIRS : null;
  }

  return (
    <SceneFrame
      {...title}
      height={HEIGHT}
      colors={SKY}
      art={
        <>
          <Path
            d={makeDots(71, 90, 390, 400, [0.6, 1.8])}
            fill="#ffffff"
            opacity={0.75}
          />
          <MilkyWay x={195} y={332} width={290} height={70} angle={-22} />
          <Sparkle x={92} y={250} size={7} />
          <Sparkle x={330} y={240} size={8} />
          {Array.from({ length: BRIDGE_SPANS }, (_, index) => {
            const color = getColor(index);
            return color ? (
              <Path key={index} d={getSpanPath(index)} fill={color} />
            ) : (
              <Path
                key={index}
                d={getSpanPath(index)}
                fill="#ffffff"
                fillOpacity={0.08}
                stroke="#ffffff"
                strokeWidth={1.8}
                strokeDasharray="5 5"
              />
            );
          })}
          {[0.1, 0.23, 0.37, 0.5, 0.63, 0.77, 0.9].map((part) => {
            const { x, y } = getArchPoint(part, THICKNESS + 14);
            return <Magpie key={part} x={x} y={y} scale={0.9} />;
          })}
        </>
      }
    >
      {(scale) => (
        <>
          <View style={{ position: "absolute", top: 64, left: 0, right: 0 }}>
            {children}
          </View>
          <View
            style={{
              position: "absolute",
              left: myEnd.x * scale - 22,
              top: myEnd.y * scale - 52,
            }}
          >
            <UserAvatar
              name={user?.name ?? ""}
              avatarUrl={user?.avatarUrl ?? null}
              look={user?.look ?? null}
              size={44}
            />
          </View>
          <View
            style={{
              position: "absolute",
              left: theirEnd.x * scale - 22,
              top: theirEnd.y * scale - 52,
            }}
          >
            {bridge ? (
              <Pressable
                role="button"
                aria-label={t("social.profile.viewPartner", {
                  name: bridge.partner.name,
                })}
                onPress={onOpenPartner}
                className="active:opacity-80"
              >
                <UserAvatar
                  name={bridge.partner.name}
                  avatarUrl={bridge.partner.avatarUrl}
                  look={bridge.partner.look}
                  size={44}
                />
              </Pressable>
            ) : (
              onPick && (
                <Pressable
                  role="button"
                  testID="bridge-add"
                  aria-label={t("climb.bridge.pick")}
                  onPress={onPick}
                  className="h-11 w-11 items-center justify-center rounded-full border-2 border-dashed border-white bg-white/20 active:opacity-75"
                >
                  <Icon as={UserPlus} size={19} color="#ffffff" />
                </Pressable>
              )
            )}
          </View>
          {bridge && (
            <View
              className="absolute left-4 right-4 flex-row justify-between"
              style={{ top: 384 * scale - 12 - 22 }}
            >
              <Tag color={MINE}>{t("climb.bridge.me", { count: mine })}</Tag>
              <Tag color={THEIRS}>
                {t("climb.bridge.them", {
                  name: bridge.partner.name.split(" (")[0],
                  count: theirs,
                })}
              </Tag>
            </View>
          )}
        </>
      )}
    </SceneFrame>
  );
}

function Tag({ color, children }: { color: string; children: string }) {
  return (
    <View
      className="max-w-[48%] rounded-full px-3 py-1"
      style={{ backgroundColor: color }}
    >
      <Text
        numberOfLines={1}
        className="text-[13px] font-extrabold"
        style={{ color: "#141b3c" }}
      >
        {children}
      </Text>
    </View>
  );
}
