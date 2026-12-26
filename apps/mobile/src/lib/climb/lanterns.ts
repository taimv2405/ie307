import type { ClimbFloor, ClimbLantern } from "@ie307/contracts";
import {
  GraduationCap,
  type LucideIcon,
  Sparkles,
  Swords,
  Users,
} from "lucide-react-native";

/** On the Milky Way the bridge lights the third lantern. */
export type LanternTask = ClimbLantern | "bridge";

export function getLanternTask(
  floor: ClimbFloor,
  lantern: ClimbLantern,
): LanternTask {
  return floor === "river" && lantern === "bond" ? "bridge" : lantern;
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
};

/** Where each lantern is lit. The bridge is built on its own floor. */
export const TASK_ROUTES = {
  duel: "/chats",
  study: "/exam",
  bond: "/match",
} as const;
