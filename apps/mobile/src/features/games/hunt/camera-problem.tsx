import { CameraOff } from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

type CameraProblemProps = { text: string; children?: ReactNode };

export function CameraProblem({ text, children }: CameraProblemProps) {
  return (
    <View
      testID="hunt-no-camera"
      className="flex-1 items-center justify-center gap-3 px-8"
    >
      <Icon as={CameraOff} size={40} className="text-white" />
      <Text className="text-center font-bold text-white">{text}</Text>
      {children}
    </View>
  );
}
