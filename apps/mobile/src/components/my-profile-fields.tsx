import {
  type InterestId,
  JLPT_LEVELS,
  type JlptLevel,
  MAX_INTERESTS,
} from "@ie307/contracts";
import { MapPin, Pencil, Plus } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  TextInput,
  View,
} from "react-native";

import { CitySheet } from "@/components/city-sheet";
import { InterestChips, InterestTags } from "@/components/interest-chips";
import type { LookTab } from "@/components/look/profile-banner";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import type { AuthUser } from "@/lib/auth";
import { useSaveProfile } from "@/lib/auth/use-save-profile";
import { toAppLanguage } from "@/lib/i18n";
import { getCityName } from "@/lib/location/cities";
import { logger } from "@/lib/logger";
import { getStyleName } from "@/lib/look/style-parts";
import { cn } from "@/lib/utils";

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 80;
const MAX_BIO_LENGTH = 240;
const WEB_FOCUS_RING = Platform.select({
  web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
});

export type ProfileField = "name" | "level" | "bio" | "interests";

type MyProfileFieldsProps = {
  user: AuthUser;
  /** Shown next to the level, as on everyone else's profile. */
  status: ReactNode;
  editing: ProfileField | null;
  onEdit: (field: ProfileField | null) => void;
  onOpenLook: (tab: LookTab) => void;
};

/** Everything learners can change about themselves; tapping any of it edits it. */
export function MyProfileFields({
  user,
  status,
  editing,
  onEdit,
  onOpenLook,
}: MyProfileFieldsProps) {
  const { t, i18n } = useTranslation();
  const [choosingCity, setChoosingCity] = useState(false);
  const bio = user.bio?.trim() ?? "";
  const { look } = user;

  const drawing = look?.picture === "drawing" ? look.drawing : null;

  const lookChips: { tab: LookTab; label: string; isEmpty: boolean }[] = [
    {
      tab: "avatar",
      isEmpty: !drawing && !user.avatarUrl,
      label: drawing
        ? t("social.profile.style", { name: getStyleName(drawing.style) })
        : user.avatarUrl
          ? t("social.profile.mine.photo")
          : t("social.profile.mine.addAvatar"),
    },
    {
      tab: "frame",
      isEmpty: !look?.frame,
      label: look?.frame
        ? t("social.profile.frame", { name: t(`look.frames.${look.frame}`) })
        : t("social.profile.mine.addFrame"),
    },
    {
      tab: "cover",
      isEmpty: !look?.cover,
      label: look?.cover
        ? t("social.profile.cover", { name: getStyleName(look.cover.style) })
        : t("social.profile.mine.addCover"),
    },
  ];

  return (
    <View className="w-full items-center gap-3">
      {editing === "name" ? (
        <NameEditor name={user.name} onDone={() => onEdit(null)} />
      ) : (
        <Pressable
          role="button"
          testID="my-profile-name"
          aria-label={`${t("social.profile.mine.editName")}: ${user.name}`}
          onPress={() => onEdit("name")}
          className={cn(
            "min-h-11 max-w-full flex-row items-center gap-2 rounded-2xl px-3 active:bg-muted",
            WEB_FOCUS_RING,
          )}
        >
          <Text className="shrink text-center text-xl font-black">
            {user.name}
          </Text>
          <Icon as={Pencil} size={15} className="text-primary" />
        </Pressable>
      )}

      <View className="flex-row items-center gap-2">
        <Pressable
          role="button"
          testID="my-profile-level"
          aria-expanded={editing === "level"}
          aria-label={`${t("settings.profile.jlptLevelLabel")}: ${user.jlptLevel}`}
          hitSlop={8}
          onPress={() => onEdit(editing === "level" ? null : "level")}
          className={cn(
            "flex-row items-center gap-1.5 rounded-full bg-primary-container px-3 py-1 active:opacity-75",
            WEB_FOCUS_RING,
          )}
        >
          <Text className="text-xs font-extrabold text-primary-container-foreground">
            JLPT {user.jlptLevel}
          </Text>
          <Icon
            as={Pencil}
            size={11}
            className="text-primary-container-foreground"
          />
        </Pressable>
        {status}
      </View>
      {editing === "level" && (
        <LevelEditor level={user.jlptLevel} onDone={() => onEdit(null)} />
      )}

      <Pressable
        role="button"
        testID="my-profile-city"
        hitSlop={6}
        onPress={() => setChoosingCity(true)}
        className={cn(
          "min-h-8 flex-row items-center gap-1.5 rounded-full px-3 active:bg-muted",
          WEB_FOCUS_RING,
        )}
      >
        <Icon as={MapPin} size={14} className="text-primary" />
        <Text className="shrink text-[13px] font-semibold">
          {user.city
            ? getCityName(user.city, toAppLanguage(i18n.resolvedLanguage)).full
            : t("social.place.add")}
        </Text>
        <Icon as={Pencil} size={12} className="text-primary" />
      </Pressable>

      <View className="flex-row flex-wrap justify-center gap-2">
        {lookChips.map(({ tab, label, isEmpty }) => (
          <Pressable
            key={tab}
            role="button"
            testID={`my-profile-${tab}`}
            hitSlop={4}
            onPress={() => onOpenLook(tab)}
            className={cn(
              "min-h-9 flex-row items-center gap-1.5 rounded-full px-3 active:opacity-75",
              isEmpty ? "border border-dashed border-primary" : "bg-muted",
              WEB_FOCUS_RING,
            )}
          >
            <Text
              className={cn("text-xs font-bold", isEmpty && "text-primary")}
            >
              {label}
            </Text>
            <Icon
              as={isEmpty ? Plus : Pencil}
              size={11}
              className="text-primary"
            />
          </Pressable>
        ))}
      </View>

      {editing === "bio" ? (
        <BioEditor bio={bio} onDone={() => onEdit(null)} />
      ) : (
        <Pressable
          role="button"
          testID="my-profile-bio"
          aria-label={`${t("social.profile.mine.editBio")}: ${bio}`}
          onPress={() => onEdit("bio")}
          className={cn(
            "min-h-12 w-full flex-row items-center gap-3 rounded-2xl bg-muted/55 px-4 py-3 active:opacity-75",
            WEB_FOCUS_RING,
          )}
        >
          <Text
            className={cn(
              "flex-1 text-sm font-medium leading-5",
              bio.length === 0 && "text-muted-foreground",
            )}
          >
            {bio.length > 0 ? bio : t("settings.profile.bioEmptyPrompt")}
          </Text>
          <Icon as={Pencil} size={14} className="text-primary" />
        </Pressable>
      )}

      <View className="w-full gap-2">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
          {t("social.profile.interests")}
        </Text>
        {editing === "interests" ? (
          <InterestsEditor
            interests={user.interests}
            onDone={() => onEdit(null)}
          />
        ) : (
          <Pressable
            role="button"
            testID="my-profile-interests"
            aria-label={`${t("social.profile.mine.editInterests")}: ${user.interests.map((id) => t(`interests.${id}`)).join(", ")}`}
            onPress={() => onEdit("interests")}
            className={cn(
              "min-h-12 w-full flex-row items-center gap-3 rounded-2xl bg-muted/55 px-4 py-3 active:opacity-75",
              WEB_FOCUS_RING,
            )}
          >
            <View className="flex-1">
              {user.interests.length > 0 ? (
                <InterestTags ids={user.interests} />
              ) : (
                <Text className="text-sm font-medium text-muted-foreground">
                  {t("social.profile.mine.addInterests")}
                </Text>
              )}
            </View>
            <Icon as={Pencil} size={14} className="text-primary" />
          </Pressable>
        )}
      </View>

      <CitySheet
        visible={choosingCity}
        onClose={() => setChoosingCity(false)}
      />
    </View>
  );
}

/** Keeps the editor open with a message when saving fails. */
function useFieldSave(onDone: () => void) {
  const { t } = useTranslation();
  const saveProfile = useSaveProfile();
  const [isSaving, setIsSaving] = useState(false);
  const [errorText, setErrorText] = useState("");

  async function save(changes: Parameters<typeof saveProfile>[0]) {
    setIsSaving(true);
    setErrorText("");
    try {
      await saveProfile(changes);
      onDone();
    } catch (error) {
      logger.error("Could not save a profile field", error);
      setErrorText(t("settings.profile.saveFailed"));
      setIsSaving(false);
    }
  }

  return { save, isSaving, errorText, setErrorText };
}

function NameEditor({ name, onDone }: { name: string; onDone: () => void }) {
  const { t } = useTranslation();
  const { save, isSaving, errorText, setErrorText } = useFieldSave(onDone);
  const [draft, setDraft] = useState(name);

  function submit() {
    const next = draft.trim();
    if (next.length < MIN_NAME_LENGTH) {
      setErrorText(t("auth.errors.nameShort"));
    } else if (next === name) {
      onDone();
    } else {
      void save({ name: next });
    }
  }

  return (
    <View className="w-full gap-2">
      <TextInput
        autoFocus
        testID="my-profile-name-input"
        aria-label={t("auth.fields.name")}
        value={draft}
        onChangeText={(value) => {
          setDraft(value);
          setErrorText("");
        }}
        onSubmitEditing={submit}
        returnKeyType="done"
        maxLength={MAX_NAME_LENGTH}
        editable={!isSaving}
        placeholder={t("auth.placeholders.name")}
        placeholderTextColor="#8E8A97"
        className="h-12 rounded-2xl border-2 border-primary bg-background px-4 text-center text-base font-bold text-foreground"
      />
      <EditorFooter
        errorText={errorText}
        isSaving={isSaving}
        onCancel={onDone}
        onSave={submit}
      />
    </View>
  );
}

function BioEditor({ bio, onDone }: { bio: string; onDone: () => void }) {
  const { t } = useTranslation();
  const { save, isSaving, errorText, setErrorText } = useFieldSave(onDone);
  const [draft, setDraft] = useState(bio);

  function submit() {
    const next = draft.trim();
    if (next === bio) onDone();
    else void save({ bio: next || null });
  }

  return (
    <View className="w-full gap-2">
      <TextInput
        autoFocus
        multiline
        testID="my-profile-bio-input"
        aria-label={t("settings.profile.bioLabel")}
        value={draft}
        onChangeText={(value) => {
          setDraft(value);
          setErrorText("");
        }}
        maxLength={MAX_BIO_LENGTH}
        numberOfLines={3}
        textAlignVertical="top"
        editable={!isSaving}
        placeholder={t("settings.profile.bioPlaceholder")}
        placeholderTextColor="#8E8A97"
        className="min-h-24 rounded-2xl border-2 border-primary bg-background px-4 py-3 text-sm font-semibold leading-5 text-foreground"
      />
      <EditorFooter
        note={`${draft.length}/${MAX_BIO_LENGTH}`}
        errorText={errorText}
        isSaving={isSaving}
        onCancel={onDone}
        onSave={submit}
      />
    </View>
  );
}

function InterestsEditor({
  interests,
  onDone,
}: {
  interests: InterestId[];
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { save, isSaving, errorText, setErrorText } = useFieldSave(onDone);
  const [draft, setDraft] = useState(interests);

  function submit() {
    if (draft.join() === interests.join()) onDone();
    else void save({ interests: draft });
  }

  return (
    <View className="w-full gap-3">
      <InterestChips
        label={t("social.profile.interests")}
        value={draft}
        max={MAX_INTERESTS}
        disabled={isSaving}
        onChange={(value) => {
          setDraft(value);
          setErrorText("");
        }}
      />
      <EditorFooter
        note={t("social.profile.mine.interestsCount", {
          count: draft.length,
          max: MAX_INTERESTS,
        })}
        errorText={errorText}
        isSaving={isSaving}
        onCancel={onDone}
        onSave={submit}
      />
    </View>
  );
}

type EditorFooterProps = {
  note?: string;
  errorText: string;
  isSaving: boolean;
  onCancel: () => void;
  onSave: () => void;
};

function EditorFooter({
  note,
  errorText,
  isSaving,
  onCancel,
  onSave,
}: EditorFooterProps) {
  const { t } = useTranslation();

  return (
    <View className="flex-row items-center gap-2">
      <View className="flex-1">
        {errorText.length > 0 ? (
          <Text role="alert" className="text-xs font-bold text-destructive">
            {errorText}
          </Text>
        ) : (
          note && (
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className="text-xs font-bold text-muted-foreground"
            >
              {note}
            </Text>
          )
        )}
      </View>
      <Button
        testID="my-profile-cancel"
        variant="ghost"
        size="sm"
        disabled={isSaving}
        onPress={onCancel}
      >
        <Text>{t("settings.profile.cancel")}</Text>
      </Button>
      <Button
        testID="my-profile-save"
        size="sm"
        disabled={isSaving}
        onPress={onSave}
      >
        {isSaving && <ActivityIndicator size="small" />}
        <Text>{t("look.save")}</Text>
      </Button>
    </View>
  );
}

function LevelEditor({
  level,
  onDone,
}: {
  level: JlptLevel;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { save, isSaving, errorText } = useFieldSave(onDone);
  const [picked, setPicked] = useState(level);

  function pick(next: JlptLevel) {
    if (next === level) {
      onDone();
      return;
    }
    setPicked(next);
    void save({ jlptLevel: next });
  }

  return (
    <View className="w-full gap-2">
      <View
        role="radiogroup"
        aria-label={t("settings.profile.jlptLevelLabel")}
        className="flex-row gap-1.5"
      >
        {JLPT_LEVELS.map((item) => {
          const isSelected = item === picked;
          return (
            <Pressable
              key={item}
              role="radio"
              aria-checked={isSelected}
              testID={`my-profile-level-${item}`}
              disabled={isSaving}
              onPress={() => pick(item)}
              className={cn(
                "h-11 flex-1 items-center justify-center rounded-xl border-2",
                isSelected
                  ? "border-primary bg-primary"
                  : "border-outline bg-background active:opacity-75",
                WEB_FOCUS_RING,
              )}
            >
              <Text
                className={cn(
                  "text-xs font-black",
                  isSelected && "text-primary-foreground",
                )}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {errorText.length > 0 && (
        <Text role="alert" className="text-xs font-bold text-destructive">
          {errorText}
        </Text>
      )}
    </View>
  );
}
