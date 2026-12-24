// Lucian UX/UI Prompt #344 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#344

import type { City, CityId } from "@ie307/contracts";
import { Check, LocateFixed, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CityMap } from "@/components/city-map";
import { SearchField } from "@/components/search-field";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useAuthUser } from "@/lib/auth";
import { useSaveProfile } from "@/lib/auth/use-save-profile";
import { toAppLanguage } from "@/lib/i18n";
import { getCityName, searchCities } from "@/lib/location/cities";
import { detectCity } from "@/lib/location/detect-city";
import { cn } from "@/lib/utils";

type CitySheetProps = {
  visible: boolean;
  onClose: () => void;
};

export function CitySheet({ visible, onClose }: CitySheetProps) {
  const { t } = useTranslation();

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-black/50">
        <Pressable
          aria-label={t("social.place.close")}
          onPress={onClose}
          className="h-[8%]"
        />
        <View className="w-full max-w-xl flex-1 self-center rounded-t-[30px] border-t-2 border-outline bg-card">
          <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
            <CityForm onClose={onClose} />
          </SafeAreaView>
        </View>
      </View>
    </Modal>
  );
}

/** Starts again from the saved city each time the sheet opens. */
function CityForm({ onClose }: { onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const savedCity = useAuthUser()?.city ?? null;
  const saveProfile = useSaveProfile();

  const [city, setCity] = useState<CityId | null>(savedCity);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<"detecting" | "saving" | null>(null);
  const [errorText, setErrorText] = useState("");

  const picked = city && getCityName(city, language);

  async function detect() {
    setBusy("detecting");
    setErrorText("");
    const result = await detectCity();
    if (result.city) {
      setCity(result.city);
      setQuery("");
    } else {
      setErrorText(t(`social.place.failed.${result.reason}`));
    }
    setBusy(null);
  }

  async function save(next: CityId | null) {
    setBusy("saving");
    setErrorText("");
    try {
      await saveProfile({ city: next });
      onClose();
    } catch {
      setErrorText(t("social.place.failed.save"));
      setBusy(null);
    }
  }

  return (
    <View className="flex-1 gap-3 px-5 pt-4">
      <View className="flex-row items-center justify-between gap-3">
        <Text role="heading" className="shrink text-xl font-black">
          {t("social.place.title")}
        </Text>
        <Pressable
          role="button"
          aria-label={t("social.place.close")}
          onPress={onClose}
          className="h-10 w-10 items-center justify-center rounded-full bg-muted active:opacity-75"
        >
          <Icon as={X} size={18} />
        </Pressable>
      </View>

      <View className="h-[172px] justify-end overflow-hidden rounded-3xl p-2.5">
        <CityMap pinKey={city} />
        <View className="flex-row items-center gap-2.5 rounded-2xl bg-card py-2.5 pl-3.5 pr-2.5">
          <View className="min-w-0 flex-1">
            <Text numberOfLines={1} className="text-sm font-extrabold">
              {picked ? picked.name : t("social.place.tip")}
            </Text>
            {picked && (
              <Text
                numberOfLines={1}
                className="text-xs font-semibold text-muted-foreground"
              >
                {picked.country}
              </Text>
            )}
          </View>
          <Button
            testID="city-save"
            size="sm"
            disabled={city === null || busy !== null}
            onPress={() => void save(city)}
          >
            {busy === "saving" && <ActivityIndicator size="small" />}
            <Text>{t("social.place.save")}</Text>
          </Button>
        </View>
      </View>

      <Text className="text-[13px] leading-5 text-muted-foreground">
        {t("social.place.body")}
      </Text>

      <Button
        testID="city-detect"
        variant="secondary"
        disabled={busy !== null}
        onPress={() => void detect()}
      >
        {busy === "detecting" ? (
          <ActivityIndicator size="small" />
        ) : (
          <Icon as={LocateFixed} size={18} />
        )}
        <Text>
          {busy === "detecting"
            ? t("social.place.detecting")
            : t("social.place.detect")}
        </Text>
      </Button>

      {errorText.length > 0 && (
        <Text role="alert" className="text-[13px] font-bold text-destructive">
          {errorText}
        </Text>
      )}

      <SearchField
        testID="city-search"
        value={query}
        onChangeText={setQuery}
        placeholder={t("social.place.search")}
        clearLabel={t("social.chat.tray.clearSearch")}
      />

      <FlatList
        data={searchCities(query)}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        className="flex-1"
        contentContainerClassName="pb-4"
        extraData={city}
        renderItem={({ item }) => (
          <CityRow
            city={item}
            selected={item.id === city}
            onPress={() => setCity(item.id)}
          />
        )}
        ListEmptyComponent={
          <Text className="px-4 py-8 text-center text-sm text-muted-foreground">
            {t("social.place.noResults", { query: query.trim() })}
          </Text>
        }
      />

      {savedCity !== null && (
        <Button
          testID="city-remove"
          variant="ghost"
          disabled={busy !== null}
          onPress={() => void save(null)}
        >
          <Text className="text-destructive">{t("social.place.remove")}</Text>
        </Button>
      )}
    </View>
  );
}

type CityRowProps = {
  city: City;
  selected: boolean;
  onPress: () => void;
};

function CityRow({ city, selected, onPress }: CityRowProps) {
  const { i18n } = useTranslation();
  const { name, country } = getCityName(
    city.id,
    toAppLanguage(i18n.resolvedLanguage),
  );

  return (
    <Pressable
      role="radio"
      testID={`city-${city.id}`}
      aria-checked={selected}
      onPress={onPress}
      className={cn(
        "min-h-12 flex-row items-center gap-3 rounded-2xl px-3.5 py-2 active:bg-muted",
        selected && "bg-primary-container",
      )}
    >
      <Text
        numberOfLines={1}
        className={cn(
          "shrink text-[15px] font-bold",
          selected && "text-primary-container-foreground",
        )}
      >
        {name}
      </Text>
      <Text
        numberOfLines={1}
        className="flex-1 text-right text-[13px] text-muted-foreground"
      >
        {country}
      </Text>
      {selected && <Icon as={Check} size={18} className="text-primary" />}
    </Pressable>
  );
}
