import {
  type ClimbFloor,
  type ClimbLantern,
  isHiddenFloor,
} from "@ie307/contracts";
import {
  GraduationCap,
  type LucideIcon,
  MessagesSquare,
  Sparkles,
  Swords,
  Users,
} from "lucide-react-native";

/**
 * What lights the third lantern is not the same everywhere: on the Milky Way it
 * is the bridge, and below the palace old acquaintances count as well.
 */
export type LanternTask = ClimbLantern | "bridge" | "chat";

export function getLanternTask(
  floor: ClimbFloor,
  lantern: ClimbLantern,
): LanternTask {
  if (lantern !== "bond") return lantern;
  if (floor === "river") return "bridge";
  return isHiddenFloor(floor) ? "chat" : "bond";
}

export const LANTERN_SIGNS: Record<ClimbLantern, string> = {
  duel: "闘",
  study: "学",
  bond: "縁",
};

export const TASK_ICONS: Record<LanternTask, LucideIcon> = {
  duel: Swords,
  study: GraduationCap,
  bond: Users,
  bridge: Sparkles,
  chat: MessagesSquare,
};

/** Where each lantern is lit. The bridge is built on its own floor. */
export const TASK_ROUTES = {
  duel: "/chats",
  study: "/exam",
  bond: "/match",
  chat: "/chats",
} as const;
