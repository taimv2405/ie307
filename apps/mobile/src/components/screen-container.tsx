import type { ComponentProps } from "react";
import { SafeAreaView } from "react-native-safe-area-context";

type ScreenContainerProps = ComponentProps<typeof SafeAreaView>;

const DEFAULT_EDGES: ScreenContainerProps["edges"] = [
  "left",
  "right",
  "bottom",
];

export function ScreenContainer({
  edges = DEFAULT_EDGES,
  style,
  ...props
}: ScreenContainerProps) {
  return <SafeAreaView edges={edges} style={[{ flex: 1 }, style]} {...props} />;
}
