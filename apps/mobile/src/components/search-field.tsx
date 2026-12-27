import { Search, X } from "lucide-react-native";
import { Platform, Pressable, TextInput, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

type SearchFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  clearLabel: string;
  testID?: string;
  className?: string;
};

export function SearchField({
  value,
  onChangeText,
  placeholder,
  clearLabel,
  testID,
  className,
}: SearchFieldProps) {
  return (
    <View
      className={cn(
        "h-11 flex-row items-center gap-2 rounded-2xl bg-muted px-3.5",
        className,
      )}
    >
      <Icon as={Search} size={16} className="text-muted-foreground" />
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        aria-label={placeholder}
        placeholderTextColor="#7A879A"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        className={cn(
          "h-full min-w-0 flex-1 py-0 font-sans text-sm font-semibold text-foreground",
          Platform.select({ web: "outline-none" }),
        )}
      />
      {value.length > 0 && (
        <Pressable
          role="button"
          aria-label={clearLabel}
          hitSlop={10}
          onPress={() => onChangeText("")}
          className="active:opacity-60"
        >
          <Icon as={X} size={16} className="text-muted-foreground" />
        </Pressable>
      )}
    </View>
  );
}
