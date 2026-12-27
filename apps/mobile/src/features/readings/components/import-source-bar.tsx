import {
  Camera,
  ClipboardPaste,
  ImagePlus,
  type LucideIcon,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type ImportSourceBarProps = {
  disabled: boolean;
  onCamera: () => void;
  onGallery: () => void;
  onPaste: () => void;
};

type SourceTileProps = {
  icon: LucideIcon;
  label: string;
  badgeClassName: string;
  iconClassName: string;
  disabled: boolean;
  onPress: () => void;
};

function SourceTile({
  icon,
  label,
  badgeClassName,
  iconClassName,
  disabled,
  onPress,
}: SourceTileProps) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      disabled={disabled}
      onPress={onPress}
      className={cn(
        "flex-1 items-center gap-2.5 rounded-3xl border-2 border-outline bg-card px-2 py-4 active:opacity-80",
        disabled && "opacity-50",
      )}
    >
      <View
        className={cn(
          "h-12 w-12 items-center justify-center rounded-2xl",
          badgeClassName,
        )}
      >
        <Icon as={icon} size={22} className={iconClassName} />
      </View>
      <Text
        numberOfLines={1}
        className="text-sm font-extrabold text-card-foreground"
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function ImportSourceBar({
  disabled,
  onCamera,
  onGallery,
  onPaste,
}: ImportSourceBarProps) {
  const { t } = useTranslation();

  return (
    <View className="flex-row gap-3">
      <SourceTile
        icon={Camera}
        label={t("readings.import.sourceCamera")}
        badgeClassName="bg-primary-container"
        iconClassName="text-primary-container-foreground"
        disabled={disabled}
        onPress={onCamera}
      />
      <SourceTile
        icon={ImagePlus}
        label={t("readings.import.sourceGallery")}
        badgeClassName="bg-secondary"
        iconClassName="text-primary"
        disabled={disabled}
        onPress={onGallery}
      />
      <SourceTile
        icon={ClipboardPaste}
        label={t("readings.import.sourcePaste")}
        badgeClassName="bg-success-container"
        iconClassName="text-success"
        disabled={disabled}
        onPress={onPaste}
      />
    </View>
  );
}
