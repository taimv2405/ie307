import type { MaryHaunting } from "@ie307/contracts";
import { Image } from "expo-image";

const PICTURES = {
  ghost: require("../../../assets/images/mary/doll-shadow.webp"),
  cat: require("../../../assets/images/mary/cat.webp"),
} as const;
const DOLL_RATIO = 400 / 660;

export const CALLER_NAMES = { ghost: "メリー", cat: "タマ" } as const;

type CallerPictureProps = { haunting: MaryHaunting; height: number };

export function CallerPicture({ haunting, height }: CallerPictureProps) {
  const isDoll = haunting === "ghost";
  return (
    <Image
      source={PICTURES[haunting]}
      style={{ height, width: isDoll ? height * DOLL_RATIO : height }}
      contentFit="contain"
      accessible={false}
      aria-hidden
    />
  );
}
