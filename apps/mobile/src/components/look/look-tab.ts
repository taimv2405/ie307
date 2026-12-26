/** The parts of a look, in the order the look studio offers them. */
export const LOOK_TABS = ["avatar", "frame", "card", "season"] as const;
export type LookTab = (typeof LOOK_TABS)[number];
