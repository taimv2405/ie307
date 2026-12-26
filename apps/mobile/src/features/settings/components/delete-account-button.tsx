import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

import { Text } from "@/components/ui/text";
import { useAuthUser } from "@/lib/auth";

import { DeleteAccountSheet } from "./delete-account-sheet";

export function DeleteAccountButton() {
  const { t } = useTranslation();
  const user = useAuthUser();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;
  return (
    <>
      <Pressable
        role="button"
        testID="delete-account"
        onPress={() => setIsOpen(true)}
        className="min-h-12 items-center justify-center rounded-3xl px-4 active:bg-destructive-container"
      >
        <Text className="text-sm font-bold text-destructive">
          {t("settings.deleteAccount.title")}
        </Text>
      </Pressable>
      {isOpen && (
        <DeleteAccountSheet user={user} onClose={() => setIsOpen(false)} />
      )}
    </>
  );
}
