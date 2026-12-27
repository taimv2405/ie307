import { useTranslation } from "react-i18next";
import { Linking, Pressable } from "react-native";

import { Text } from "@/components/ui/text";

const DICTIONARY_LICENCE = "https://www.edrdg.org/edrdg/licence.html";

export function DictionaryCredit() {
  const { t } = useTranslation();
  return (
    <Pressable
      role="link"
      hitSlop={8}
      onPress={() => void Linking.openURL(DICTIONARY_LICENCE)}
      className="self-center active:opacity-70"
    >
      <Text className="text-center text-xs text-muted-foreground">
        {t("social.lookup.credit")}
      </Text>
    </Pressable>
  );
}
