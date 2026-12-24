import { Volume2 } from "lucide-react-native";
import { Pressable } from "react-native";

import { Icon } from "@/components/ui/icon";

type ListenButtonProps = {
  label: string;
  testID: string;
  onPress: () => void;
};

export function ListenButton({ label, testID, onPress }: ListenButtonProps) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      testID={testID}
      className="h-12 w-12 items-center justify-center rounded-full bg-primary-container active:opacity-70"
      onPress={onPress}
    >
      <Icon
        as={Volume2}
        size={24}
        className="text-primary-container-foreground"
      />
    </Pressable>
  );
}
