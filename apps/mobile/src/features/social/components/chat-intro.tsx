import type { ChatPartner } from "@ie307/contracts";
import { Bot } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { CityLabel } from "@/components/city-label";
import { FriendActions } from "@/components/friend-actions";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/user-avatar";

type ChatIntroProps = { partner: ChatPartner; onOpenProfile: () => void };

/** Who this is and where they are, above the first message. */
export function ChatIntro({ partner, onOpenProfile }: ChatIntroProps) {
  const { t } = useTranslation();

  return (
    <View className="items-center gap-1.5 px-6 pb-4">
      <Pressable
        role="button"
        testID="chat-intro-avatar"
        aria-label={t("social.profile.viewPartner", { name: partner.name })}
        onPress={onOpenProfile}
        className="active:opacity-75"
      >
        <UserAvatar
          name={partner.name}
          avatarUrl={partner.avatarUrl}
          look={partner.look}
          size={76}
          animated
        />
      </Pressable>
      <Text className="mt-1 text-center text-lg font-black">
        {partner.name}
      </Text>
      {partner.city && (
        <CityLabel
          city={partner.city}
          showDistance
          className="text-[13px] text-foreground"
        />
      )}
      {partner.isAi && (
        <View
          testID="chat-ai-notice"
          className="my-1 max-w-[320px] flex-row items-center gap-3 rounded-2xl bg-muted px-4 py-2.5"
        >
          <Icon as={Bot} size={20} className="text-primary" />
          <Text className="shrink text-[13px] font-semibold leading-[18px]">
            {t("social.ai.notice", { name: partner.name })}
          </Text>
        </View>
      )}
      <Text className="text-center text-[13px] text-muted-foreground">
        {t("social.chat.intro", { name: partner.name })}
      </Text>
      <View className="mt-1.5 w-full max-w-[300px]">
        <FriendActions userId={partner.id} name={partner.name} />
      </View>
    </View>
  );
}
