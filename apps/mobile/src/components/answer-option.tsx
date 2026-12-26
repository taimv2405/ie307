import { CheckCircle2, XCircle } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

const LABELS = ["A", "B", "C", "D"] as const;

const STYLES = {
  idle: {
    box: "border-outline bg-card",
    badge: "bg-muted",
    label: "text-muted-foreground",
    text: "text-card-foreground",
  },
  selected: {
    box: "border-primary bg-primary-container",
    badge: "bg-primary",
    label: "text-primary-foreground",
    text: "text-primary-container-foreground",
  },
  correct: {
    box: "border-success bg-success-container",
    badge: "bg-success",
    label: "text-white",
    text: "text-success",
  },
  wrong: {
    box: "border-destructive bg-destructive-container",
    badge: "bg-destructive",
    label: "text-white",
    text: "text-destructive",
  },
} as const;

export type AnswerState = keyof typeof STYLES;

/** What to show for an option, before and after the answer is given away. */
export function getAnswerState(
  option: number,
  picked: number | undefined,
  /** Left out while it is still a secret. */
  correct?: number,
): AnswerState {
  if (correct === undefined) {
    return option === picked ? "selected" : "idle";
  }
  if (option === correct) return "correct";
  return option === picked ? "wrong" : "idle";
}

type AnswerOptionProps = {
  index: number;
  text: string;
  state: AnswerState;
  disabled?: boolean;
  testID?: string;
  onPress: () => void;
};

export function AnswerOption({
  index,
  text,
  state,
  disabled,
  testID,
  onPress,
}: AnswerOptionProps) {
  const style = STYLES[state];
  return (
    <Pressable
      role="button"
      testID={testID}
      disabled={disabled}
      aria-selected={state === "selected"}
      onPress={onPress}
      className={cn(
        "flex-row items-center gap-3 rounded-2xl border-2 px-4 py-3.5",
        !disabled && "active:opacity-80",
        style.box,
      )}
    >
      <View
        className={cn(
          "h-7 w-7 items-center justify-center rounded-full",
          style.badge,
        )}
      >
        <Text className={cn("text-xs font-black", style.label)}>
          {LABELS[index]}
        </Text>
      </View>
      <Text className={cn("flex-1 text-base font-bold leading-6", style.text)}>
        {text}
      </Text>
      {state === "correct" && (
        <Icon as={CheckCircle2} size={20} className="text-success" />
      )}
      {state === "wrong" && (
        <Icon as={XCircle} size={20} className="text-destructive" />
      )}
    </Pressable>
  );
}
