import { Platform, TextInput, View } from "react-native";

import { Text } from "@/components/ui/text";
import { useAppColors } from "@/lib/theme/app-theme";

type TextAreaProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  maxLength: number;
  testID?: string;
};

/** A labelled box for a few sentences, with room left shown near the end. */
export function TextArea({
  label,
  value,
  onChangeText,
  placeholder,
  maxLength,
  testID,
}: TextAreaProps) {
  const colors = useAppColors();
  const isNearlyFull = value.length > maxLength * 0.8;

  return (
    <View className="gap-1.5">
      <View className="flex-row items-end justify-between gap-3">
        <Text className="shrink text-sm font-bold">{label}</Text>
        {isNearlyFull && (
          <Text className="text-xs font-semibold text-muted-foreground">
            {value.length}/{maxLength}
          </Text>
        )}
      </View>
      <TextInput
        testID={testID}
        aria-label={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        maxLength={maxLength}
        multiline
        textAlignVertical="top"
        className={
          "min-h-24 rounded-2xl border-2 border-outline bg-muted/40 px-4 py-3 text-[15px] font-semibold text-foreground" +
          Platform.select({
            web: " outline-none focus-visible:border-ring",
            default: "",
          })
        }
      />
    </View>
  );
}
