import type { StonesLaw } from "@ie307/contracts";

const SPELLINGS: Record<string, string> = { c: "C/K", ng: "NG", i: "I/Y" };

export function writeViet({ part, viet }: Pick<StonesLaw, "part" | "viet">) {
  const letters = SPELLINGS[viet] ?? viet.toUpperCase();
  if (viet === "") return "";
  return part === "initial" ? `${letters}-` : `-${letters}`;
}
