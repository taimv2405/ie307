import type { SpeakingPhrase } from "@ie307/contracts";
import { Check, ChevronDown, ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

import type { useSpeakingCatalog } from "./use-speaking-catalog";

type Props = {
  catalog: ReturnType<typeof useSpeakingCatalog>;
  selectedId: string | null;
  disabled: boolean;
  onGroupChange: (id: string | null) => void;
  onTopicChange: (id: string | null) => void;
  onPhraseChange: (phrase: SpeakingPhrase) => void;
};

function Choice({
  label,
  detail,
  branch = false,
  selected,
  disabled,
  onPress,
}: {
  label: string;
  detail?: string;
  branch?: boolean;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="button"
      disabled={disabled}
      accessibilityState={{
        selected,
        disabled,
        expanded: branch ? selected : undefined,
      }}
      onPress={onPress}
      className={cn(
        "min-h-14 flex-row items-center gap-3 rounded-2xl border-2 border-border bg-card px-4 py-3 active:opacity-80",
        selected && "border-outline bg-primary-container",
        disabled && "opacity-50",
      )}
    >
      <View className="flex-1 gap-1">
        <Text
          className={cn(
            "text-card-foreground",
            selected && "font-semibold text-primary-container-foreground",
          )}
        >
          {label}
        </Text>
        {detail && (
          <Text
            className={cn(
              "text-sm text-muted-foreground",
              selected && "text-primary-container-foreground",
            )}
          >
            {detail}
          </Text>
        )}
      </View>
      {branch ? (
        <Icon as={selected ? ChevronDown : ChevronRight} size={20} />
      ) : (
        selected && (
          <Icon
            as={Check}
            size={20}
            className="text-primary-container-foreground"
          />
        )
      )}
    </Pressable>
  );
}

export function SpeakingCatalogPicker({
  catalog,
  selectedId,
  disabled,
  onGroupChange,
  onTopicChange,
  onPhraseChange,
}: Props) {
  const { t, i18n } = useTranslation();
  const vi = (i18n.resolvedLanguage ?? i18n.language).startsWith("vi");
  const name = (item: { nameEn: string; nameVi: string }) =>
    vi ? item.nameVi : item.nameEn;

  function status(resource: {
    loading: boolean;
    error: boolean;
    data: unknown[];
    retry: () => void;
  }) {
    if (resource.loading)
      return (
        <Text accessibilityLiveRegion="polite">
          {t("speaking.catalog.loading")}
        </Text>
      );
    if (resource.error)
      return (
        <View className="gap-2">
          <Text className="text-destructive" accessibilityLiveRegion="polite">
            {t("speaking.catalog.error")}
          </Text>
          <Button
            variant="outline"
            disabled={disabled}
            onPress={resource.retry}
          >
            <Text>{t("speaking.catalog.retry")}</Text>
          </Button>
        </View>
      );
    if (!resource.data.length)
      return (
        <Text className="text-muted-foreground">
          {t("speaking.catalog.empty")}
        </Text>
      );
    return null;
  }

  return (
    <View className="gap-3">
      <Text variant="h4">{t("speaking.catalog.chooseGroup")}</Text>
      {status(catalog.groups)}
      {catalog.groups.data.map((group) => {
        const expanded = catalog.groupId === group.id;
        return (
          <View key={group.id} className="gap-2">
            <Choice
              branch
              label={name(group)}
              selected={expanded}
              disabled={disabled}
              onPress={() => onGroupChange(expanded ? null : group.id)}
            />
            {expanded && (
              <View className="gap-2 border-l border-border pl-3">
                {status(catalog.topics)}
                {catalog.topics.data.map((topic) => {
                  const topicExpanded = catalog.topicId === topic.id;
                  return (
                    <View key={topic.id} className="gap-2">
                      <Choice
                        branch
                        label={name(topic)}
                        selected={topicExpanded}
                        disabled={disabled}
                        onPress={() =>
                          onTopicChange(topicExpanded ? null : topic.id)
                        }
                      />
                      {topicExpanded && (
                        <View className="gap-2 border-l border-border pl-3">
                          {status(catalog.phrases)}
                          {catalog.phrases.data.map((phrase) => (
                            <Choice
                              key={phrase.id}
                              label={phrase.english}
                              detail={`${phrase.difficulty} · ${phrase.vietnamese}`}
                              selected={selectedId === phrase.id}
                              disabled={disabled}
                              onPress={() => onPhraseChange(phrase)}
                            />
                          ))}
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}
