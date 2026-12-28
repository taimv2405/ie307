import { ChevronLeft } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from "react-native";

import { LUCIAN_LIGHT } from "../lucian-tokens";

export function BackButton({
  onPress,
  style,
}: {
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      testID="auth-back"
      role="button"
      accessibilityLabel={t("auth.accounts.back")}
      onPress={onPress}
      style={[styles.button, style]}
    >
      <ChevronLeft size={20} color={LUCIAN_LIGHT.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: LUCIAN_LIGHT.surface,
    borderWidth: 1,
    borderColor: LUCIAN_LIGHT.line,
  },
});
