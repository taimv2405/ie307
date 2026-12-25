import { Image } from "expo-image";

// Fluent Emoji 3D (MIT), see assets/images/illustrations/LICENSE.txt.
const SOURCES = {
  amphora: require("../../assets/images/illustrations/amphora.webp"),
  coffee: require("../../assets/images/illustrations/hot-beverage.png"),
  drinks: require("../../assets/images/illustrations/clinking-beer-mugs.png"),
  eatOut: require("../../assets/images/illustrations/steaming-bowl.png"),
  fire: require("../../assets/images/illustrations/fire.png"),
  gaming: require("../../assets/images/illustrations/video-game.png"),
  groceries: require("../../assets/images/illustrations/shopping-cart.png"),
  gym: require("../../assets/images/illustrations/flexed-biceps.png"),
  hangout: require("../../assets/images/illustrations/waving-hand.png"),
  movie: require("../../assets/images/illustrations/popcorn.png"),
  party: require("../../assets/images/illustrations/party-popper.png"),
  pick: require("../../assets/images/illustrations/pick.webp"),
  teamwork: require("../../assets/images/illustrations/laptop.png"),
  travel: require("../../assets/images/illustrations/airplane.png"),
  whale: require("../../assets/images/illustrations/spouting-whale.png"),
  worldMap: require("../../assets/images/illustrations/world-map.png"),
} as const;

export type IllustrationName = keyof typeof SOURCES;

type IllustrationProps = {
  name: IllustrationName;
  size: number;
};

/** Decorative only, so it is hidden from screen readers. */
export function Illustration({ name, size }: IllustrationProps) {
  return (
    <Image
      source={SOURCES[name]}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessible={false}
      aria-hidden
    />
  );
}
