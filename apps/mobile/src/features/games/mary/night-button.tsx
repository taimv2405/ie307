import type { ReactNode } from "react";
import { ActivityIndicator } from "react-native";

import { Button, type ButtonProps } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type NightButtonProps = Omit<ButtonProps, "children"> & {
  label: string;
  icon?: ReactNode;
  isBusy?: boolean;
};

export function NightButton({
  label,
  icon,
  isBusy = false,
  disabled,
  className,
  variant,
  ...props
}: NightButtonProps) {
  return (
    <Button
      variant={variant}
      aria-label={label}
      disabled={Boolean(disabled) || isBusy}
      className={cn("h-auto min-h-13 sm:h-auto", className)}
      {...props}
    >
      {isBusy ? <ActivityIndicator size="small" color="#fff" /> : icon}
      <Text
        className={cn("text-center", icon ? "max-w-[85%]" : "flex-1")}
        maxFontSizeMultiplier={1.4}
      >
        {label}
      </Text>
    </Button>
  );
}
