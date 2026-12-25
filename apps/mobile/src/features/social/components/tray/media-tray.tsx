import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";

import { SegmentedControl } from "@/components/segmented-control";
import { Text } from "@/components/ui/text";

import { EmojiBrowser } from "./emoji-browser";
import { GifBrowser } from "./gif-browser";
import type { Emoji } from "../../emoji/emoji";
import { KAOMOJI } from "../../emoji/kaomoji";
import type { Gif } from "../../gif/giphy";

const PANES = ["emoji", "sticker", "gif", "kaomoji"] as const;
type Pane = (typeof PANES)[number];

type MediaTrayProps = {
  /** Emoji and kaomoji go into the draft; stickers and GIFs are sent at once. */
  onInsertText: (text: string) => void;
  onSendSticker: (sticker: Emoji) => void;
  onSendGif: (gif: Gif) => void;
};

/** Takes the place of the keyboard below the message field. */
export function MediaTray({
  onInsertText,
  onSendSticker,
  onSendGif,
}: MediaTrayProps) {
  const { t } = useTranslation();
  const [pane, setPane] = useState<Pane>("emoji");

  return (
    <View testID="chat-media-tray" className="h-[336px] gap-2.5 pt-1">
      <SegmentedControl
        label={t("social.chat.tray.label")}
        value={pane}
        style={{ height: 42 }}
        options={PANES.map((value) => ({
          value,
          label: t(`social.chat.tray.${value}`),
          name: t(`social.chat.tray.${value}`),
        }))}
        onValueChange={setPane}
      />

      {pane === "emoji" && (
        <EmojiBrowser
          key="emoji"
          mode="emoji"
          onPick={({ emoji }) => onInsertText(emoji)}
        />
      )}
      {pane === "sticker" && (
        <EmojiBrowser key="sticker" mode="sticker" onPick={onSendSticker} />
      )}
      {pane === "gif" && (
        <GifBrowser
          onPick={onSendGif}
          onOpenStickers={() => setPane("sticker")}
        />
      )}
      {pane === "kaomoji" && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="flex-row flex-wrap justify-center gap-2 pb-2"
        >
          {KAOMOJI.map((face) => (
            <Pressable
              key={face}
              role="button"
              onPress={() => onInsertText(face)}
              className="h-11 items-center justify-center rounded-xl bg-muted px-3.5 active:opacity-70"
            >
              <Text className="text-sm font-bold">{face}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
