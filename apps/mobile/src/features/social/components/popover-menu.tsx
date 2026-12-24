import type { LucideIcon } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

export const MENU_ROW_HEIGHT = 48;

export type MenuItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  destructive?: boolean;
  onPress: () => void;
};

export function PopoverMenu({ items }: { items: MenuItem[] }) {
  return (
    <View
      role="menu"
      className="overflow-hidden rounded-2xl border border-outline bg-card"
    >
      {items.map(({ id, label, icon, destructive, onPress }, index) => (
        <Pressable
          key={id}
          role="menuitem"
          testID={`menu-${id}`}
          onPress={onPress}
          style={{ height: MENU_ROW_HEIGHT }}
          className={cn(
            "flex-row items-center justify-between gap-3 px-4 active:bg-muted",
            index > 0 && "border-t border-border",
          )}
        >
          <Text
            className={cn(
              "text-[15px] font-bold",
              destructive && "text-destructive",
            )}
          >
            {label}
          </Text>
          <Icon
            as={icon}
            size={18}
            className={destructive ? "text-destructive" : "text-foreground"}
          />
        </Pressable>
      ))}
    </View>
  );
}
