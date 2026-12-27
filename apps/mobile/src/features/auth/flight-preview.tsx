// Only for trying out the dragon. To be deleted before this is merged, along
// with the lines in auth-screen.tsx that say "preview".
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import type { AuthUser } from "@/lib/auth";

import { LEAVE_MS } from "./components/dragon-mood";
import { KEEPS_FIELD_FOCUSED } from "./keeps-field-focused";
import { LUCIAN_LIGHT } from "./lucian-tokens";

export const PREVIEW_USER: AuthUser = {
  id: "00000000-0000-4000-8000-000000000000",
  email: "rong@example.com",
  name: "bạn",
  role: "learner",
  provider: "email",
  avatarUrl: null,
  bio: null,
  jlptLevel: "N5",
  city: null,
  look: null,
  interests: [],
  hideCity: false,
  hideOnline: false,
  hasPassword: true,
  needsSetup: false,
};

/** How long the dragon takes to come up on a form that was just opened. */
const COMES_UP_MS = 1500;

/** Plays what follows a sign-in, without signing anyone in. */
export function useFlightPreview({
  onForm,
  openForm,
  leaveForm,
}: {
  /** Whether the form with the dragon is open already. */
  onForm: boolean;
  openForm: () => void;
  /** Called right before the welcome card takes the place of the form. */
  leaveForm: () => void;
}) {
  const [stage, setStage] = useState<"off" | "form" | "flying" | "welcome">(
    "off",
  );
  const leave = useRef(leaveForm);
  useEffect(() => {
    leave.current = leaveForm;
  });

  useEffect(() => {
    if (stage !== "form" && stage !== "flying") return;
    const timer = setTimeout(
      () => {
        if (stage === "flying") leave.current();
        setStage(stage === "form" ? "flying" : "welcome");
      },
      stage === "form" ? COMES_UP_MS : LEAVE_MS,
    );
    return () => clearTimeout(timer);
  }, [stage]);

  return {
    stage,
    play() {
      if (!onForm) openForm();
      setStage(onForm && stage === "off" ? "flying" : "form");
    },
    stop() {
      openForm();
      setStage("off");
    },
  };
}

export function FlightPreviewButton({
  busy,
  onPress,
}: {
  busy: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      {...KEEPS_FIELD_FOCUSED}
      testID="flight-preview"
      role="button"
      disabled={busy}
      onPress={onPress}
      style={[styles.button, busy && styles.busy]}
    >
      <Text style={styles.label}>▶ Thử rồng</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    right: 10,
    bottom: 10,
    zIndex: 2,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: LUCIAN_LIGHT.accent,
    backgroundColor: LUCIAN_LIGHT.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  busy: { opacity: 0.4 },
  label: { fontSize: 12, fontWeight: "700", color: LUCIAN_LIGHT.accent },
});
