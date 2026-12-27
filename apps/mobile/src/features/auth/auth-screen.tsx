// Lucian UX/UI Prompt #062 & #244 · MIT License (c) 2026 Seokwoooo
// https://lucianlabs.dev/uxui-prompt/#062 · https://lucianlabs.dev/uxui-prompt/#244

import { Globe } from "lucide-react-native";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  type LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { toast } from "sonner-native";

import {
  type AuthSessionInput,
  enterApp,
  needsPassword,
  type SavedAccount,
  useAccounts,
  useAuthActions,
  useAuthUser,
  useIsAuthenticated,
  wantsToChooseAccount,
} from "@/lib/auth";
import {
  logoutAccount,
  signInWithGoogleCredentials,
} from "@/lib/auth/auth-api";
import {
  consumePendingOAuthState,
  extractGoogleOAuthResult,
  GoogleAuthError,
  isGoogleOAuthConfigured,
  launchGoogleOAuth,
} from "@/lib/auth/google-auth";
import { setAppLanguage, toAppLanguage } from "@/lib/i18n";

import { AccountsCard } from "./components/accounts-card";
import { BackButton } from "./components/back-button";
import type { DragonMood } from "./components/dragon-mood";
import { ForgotPasswordCard } from "./components/forgot-password-card";
import { GoogleIcon } from "./components/google-icon";
import {
  DRAGON_ROOM,
  PeekingDragon,
  TAIL_ROOM,
} from "./components/peeking-dragon";
import { SignInCard } from "./components/sign-in-card";
import { SignUpCard } from "./components/sign-up-card";
import { type CardSpan, WelcomeCard } from "./components/welcome-card";
import {
  FlightPreviewButton,
  PREVIEW_USER,
  useFlightPreview,
} from "./flight-preview";
import { KEEPS_FIELD_FOCUSED } from "./keeps-field-focused";
import { LUCIAN_LIGHT, UX_EASE, UX_SPRING } from "./lucian-tokens";
import { useCardShake } from "./use-card-shake";
import { DIZZY_MS, useDizzySpell } from "./use-dizzy-spell";

export type AuthMode = "login" | "register" | "forgot";

/** What is open instead of the first thing this device should show. */
type OpenView =
  | { name: "accounts" }
  | { name: "form" }
  | { name: "password"; account: SavedAccount };

/** How long after a press the dragon's head reaches the language button. */
const HEAD_HITS_MS = 190;

type AuthScreenProps = {
  initialMode?: "login" | "register";
};

export function AuthScreen({ initialMode = "login" }: AuthScreenProps) {
  const { t, i18n } = useTranslation();
  const { forgetAccount, setSession, switchAccount } = useAuthActions();
  const user = useAuthUser();
  const accounts = useAccounts();
  const isAuthenticated = useIsAuthenticated();
  const signedInUser = isAuthenticated ? user : null;
  const reducedMotion = useReducedMotion();

  const [openView, setOpenView] = useState<OpenView | null>(() =>
    wantsToChooseAccount() ? { name: "accounts" } : null,
  );
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [dragonMood, setDragonMood] = useState<DragonMood>("watching");
  const [formCard, setFormCard] = useState<CardSpan | null>(null);
  const [prefillEmail, setPrefillEmail] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [tabWidth, setTabWidth] = useState(0);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const cardTopRef = useRef(0);
  const stageRef = useRef<ComponentRef<typeof View>>(null);
  const pillX = useSharedValue(0);
  const dragonJump = useSharedValue(0);
  const langHop = useSharedValue(0);
  const dizzySpell = useSharedValue(0);
  const { dizzy, countBump } = useDizzySpell();
  const cardShake = useCardShake();

  const currentLang = toAppLanguage(i18n.language);

  // Handle full-tab Google OAuth redirect fallback when redirect URI is root (http://localhost:8081)
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    if (window.opener && window.opener !== window) return;

    const href = window.location.href;
    if (
      !href.includes("access_token=") &&
      !href.includes("id_token=") &&
      !href.includes("code=") &&
      !href.includes("error=")
    ) {
      return;
    }

    const pending = consumePendingOAuthState();
    if (!pending) return;

    let active = true;
    void Promise.resolve().then(async () => {
      if (!active) return;
      setGoogleLoading(true);
      try {
        const oauthResult = extractGoogleOAuthResult(href, pending);
        window.history.replaceState(null, "", window.location.pathname);
        const session = await signInWithGoogleCredentials(oauthResult);
        if (!active) return;
        setSession(session);
        setOpenView(null);
        toast.success(
          t("auth.toast.googleSuccess", { name: session.user.name }),
        );
      } catch (error) {
        if (!active) return;
        window.history.replaceState(null, "", window.location.pathname);
        if (error instanceof GoogleAuthError && error.code === "CANCELLED") {
          return;
        }
        const msg =
          error instanceof Error
            ? error.message
            : t("auth.errors.googleFailed");
        toast.error(msg);
      } finally {
        if (active) setGoogleLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [setSession, t]);

  useEffect(() => {
    const target = mode === "login" ? 0 : tabWidth;
    pillX.value = withTiming(target, {
      duration: reducedMotion ? 0 : 280,
      easing: UX_SPRING,
    });
  }, [mode, tabWidth, reducedMotion, pillX]);

  const slidingTabStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }],
  }));

  const langHopStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: langHop.value }],
  }));

  function handleSwitcherLayout(event: LayoutChangeEvent) {
    const inner = Math.max(0, event.nativeEvent.layout.width - 8);
    setTabWidth(inner / 2);
  }

  /** For the welcome card to grow out of the card of the form. */
  function rememberFormCard() {
    const stage = stageRef.current?.getBoundingClientRect();
    setFormCard(
      stage
        ? {
            top: stage.top + DRAGON_ROOM,
            height: stage.height - DRAGON_ROOM - TAIL_ROOM,
          }
        : null,
    );
  }

  function handleCompleteSession(session: AuthSessionInput) {
    rememberFormCard();
    setSession(session);
    setOpenView(null);
  }

  function openForm() {
    setMode("login");
    setPrefillEmail("");
    setOpenView({ name: "form" });
  }

  function handleChooseAccount(account: SavedAccount) {
    if (!needsPassword(account)) {
      if (account.user.id === signedInUser?.id) enterApp();
      else switchAccount(account.user.id);
      return;
    }
    // Too old to be let in without asking, so the server should agree.
    if (account.tokens) void logoutAccount(account.user.id);
    if (account.user.provider === "google") {
      setOpenView({ name: "accounts" });
      void handleGooglePress();
    } else {
      setOpenView({ name: "password", account });
    }
  }

  function handleForgetAccount({ user: { id } }: SavedAccount) {
    setOpenView({ name: "accounts" });
    void logoutAccount(id);
    forgetAccount(id);
  }

  function handleToggleLanguage() {
    setAppLanguage(currentLang === "vi" ? "en" : "vi");
    if (mode === "forgot" || reducedMotion || dizzy) return;
    bumpLanguage();
    hitHead(HEAD_HITS_MS);
  }

  /** The dragon ducks, then jumps and knocks the button up with its head. */
  function bumpLanguage() {
    dragonJump.set(
      withSequence(
        withTiming(5, { duration: 80, easing: UX_EASE }),
        withTiming(-9, { duration: 110, easing: UX_EASE }),
        withTiming(0, { duration: 170, easing: Easing.in(Easing.quad) }),
      ),
    );
    langHop.set(
      withDelay(
        105,
        withSequence(
          withTiming(-9, { duration: 100, easing: UX_EASE }),
          withTiming(0, { duration: 340, easing: UX_SPRING }),
        ),
      ),
    );
  }

  /** `after` is how long it takes until the head is hit. */
  function hitHead(after = 0) {
    if (reducedMotion || !countBump()) return;
    dizzySpell.set(0);
    dizzySpell.set(
      withDelay(
        after,
        withTiming(1, { duration: DIZZY_MS - after, easing: Easing.linear }),
      ),
    );
  }

  async function handleGooglePress() {
    if (!isGoogleOAuthConfigured()) {
      toast.error(t("auth.errors.googleNotConfigured"));
      return;
    }

    setGoogleLoading(true);
    try {
      const oauthResult = await launchGoogleOAuth();
      if (!oauthResult) return;
      const session = await signInWithGoogleCredentials(oauthResult);
      handleCompleteSession(session);
      toast.success(t("auth.toast.googleSuccess", { name: session.user.name }));
    } catch (error) {
      if (error instanceof GoogleAuthError && error.code === "CANCELLED") {
        return;
      }
      if (error instanceof GoogleAuthError && error.code === "NOT_CONFIGURED") {
        toast.error(t("auth.errors.googleNotConfigured"));
        return;
      }
      const msg =
        error instanceof Error ? error.message : t("auth.errors.googleFailed");
      toast.error(msg);
    } finally {
      setGoogleLoading(false);
    }
  }

  function handleScrollToField(fieldY: number) {
    scrollRef.current?.scrollTo({
      y: Math.max(0, cardTopRef.current + DRAGON_ROOM + fieldY - 24),
      animated: !reducedMotion,
    });
  }

  const currentView =
    (openView?.name === "accounts" && accounts.length === 0
      ? null
      : openView?.name) ??
    (signedInUser ? "welcome" : accounts.length > 0 ? "accounts" : "form");
  const preview = useFlightPreview({
    onForm: currentView === "form" && mode !== "forgot",
    openForm: () => {
      setFormCard(null);
      openForm();
    },
    leaveForm: rememberFormCard,
  });
  const previewing = preview.stage === "welcome";
  const view = previewing ? "welcome" : currentView;
  const welcomeUser = previewing ? PREVIEW_USER : signedInUser;
  const passwordAccount =
    openView?.name === "password" ? openView.account.user : undefined;
  const backButton = <BackButton onPress={() => setOpenView(null)} />;

  return (
    <SafeAreaView
      edges={["top", "left", "right", "bottom"]}
      style={styles.page}
    >
      {/* Soft warm light ambient backdrop */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="lucianLightViolet" cx="18%" cy="10%" r="58%">
              <Stop offset="0%" stopColor="#7B61FF" stopOpacity={0.11} />
              <Stop offset="100%" stopColor="#F4F2EE" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="lucianLightMint" cx="86%" cy="22%" r="54%">
              <Stop offset="0%" stopColor="#1FB89A" stopOpacity={0.1} />
              <Stop offset="100%" stopColor="#F4F2EE" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="lucianLightBlue" cx="50%" cy="92%" r="60%">
              <Stop offset="0%" stopColor="#3D8BFF" stopOpacity={0.07} />
              <Stop offset="100%" stopColor="#F4F2EE" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={LUCIAN_LIGHT.page} />
          <Rect width="100%" height="440" fill="url(#lucianLightViolet)" />
          <Rect width="100%" height="440" fill="url(#lucianLightMint)" />
          <Rect width="100%" height="100%" fill="url(#lucianLightBlue)" />
        </Svg>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {view === "welcome" && welcomeUser && (
            <View style={styles.cardStage}>
              <PeekingDragon
                mood={dragonMood}
                jump={dragonJump}
                dizzy={dizzy}
                spell={dizzySpell}
                onPat={hitHead}
                sooner={formCard ? 260 : 0}
              >
                <WelcomeCard
                  user={welcomeUser}
                  before={formCard}
                  onContinue={() =>
                    previewing
                      ? preview.stop()
                      : handleChooseAccount(accounts[0])
                  }
                  onUseAnotherAccount={() => {
                    setFormCard(null);
                    if (previewing) preview.stop();
                    else if (accounts.length > 1)
                      setOpenView({ name: "accounts" });
                    else openForm();
                  }}
                />
              </PeekingDragon>
            </View>
          )}
          {view === "accounts" && (
            <>
              {signedInUser && openView && (
                <View style={styles.topRow}>{backButton}</View>
              )}
              <AccountsCard
                accounts={accounts}
                currentUserId={signedInUser?.id}
                disabled={googleLoading}
                onChoose={handleChooseAccount}
                onForget={handleForgetAccount}
                onAdd={openForm}
              />
            </>
          )}
          {view === "password" && passwordAccount && (
            <>
              <View style={styles.topRow}>{backButton}</View>
              <Animated.View style={[styles.cardStage, cardShake.style]}>
                <SignInCard
                  key={passwordAccount.id}
                  account={passwordAccount}
                  onShake={cardShake.shake}
                  onForgotPassword={(email) => {
                    openForm();
                    setPrefillEmail(email);
                    setMode("forgot");
                  }}
                  onCompleteSession={handleCompleteSession}
                />
              </Animated.View>
            </>
          )}
          {view === "form" && (
            <>
              {/* Top bar: mode switcher pill + language toggle */}
              <View style={styles.topRow}>
                {accounts.length > 0 && mode !== "forgot" && backButton}
                {mode === "forgot" ? (
                  <View style={styles.topSpacer} />
                ) : (
                  <View
                    onLayout={handleSwitcherLayout}
                    style={styles.switcherTrack}
                  >
                    {tabWidth > 0 && (
                      <Animated.View
                        pointerEvents="none"
                        style={[
                          styles.switcherPill,
                          { width: tabWidth },
                          slidingTabStyle,
                        ]}
                      />
                    )}
                    {(["login", "register"] as const).map((tab) => {
                      const active = mode === tab;
                      return (
                        <Pressable
                          key={tab}
                          testID={`auth-tab-${tab}`}
                          role="tab"
                          accessibilityState={{ selected: active }}
                          onPress={() => setMode(tab)}
                          style={styles.switcherTab}
                        >
                          <Text
                            style={[
                              styles.switcherLabel,
                              active && styles.switcherLabelActive,
                            ]}
                          >
                            {tab === "login"
                              ? t("auth.tabs.login")
                              : t("auth.tabs.register")}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                <Animated.View style={langHopStyle}>
                  <Pressable
                    {...KEEPS_FIELD_FOCUSED}
                    role="button"
                    accessibilityLabel="Switch language"
                    onPress={handleToggleLanguage}
                    cssInterop={false}
                    style={({ pressed }) => [
                      styles.langBtn,
                      pressed && styles.langBtnPressed,
                    ]}
                  >
                    <Globe size={14} color={LUCIAN_LIGHT.ink2} />
                    <Text style={styles.langBtnText}>
                      {currentLang.toUpperCase()}
                    </Text>
                  </Pressable>
                </Animated.View>
              </View>

              {/* Main Lucian card (#062 Sign-in / #244 Sign-up / #406 Forgot password) */}
              <View
                ref={stageRef}
                style={styles.cardStage}
                onLayout={(event) => {
                  cardTopRef.current = event.nativeEvent.layout.y;
                }}
              >
                {mode === "forgot" ? (
                  <ForgotPasswordCard
                    initialEmail={prefillEmail}
                    onBackToLogin={(nextEmail) => {
                      if (nextEmail !== undefined) {
                        setPrefillEmail(nextEmail);
                      }
                      setMode("login");
                    }}
                  />
                ) : (
                  <PeekingDragon
                    mood={preview.stage === "flying" ? "flying" : dragonMood}
                    jump={dragonJump}
                    dizzy={dizzy}
                    spell={dizzySpell}
                    onPat={hitHead}
                    style={cardShake.style}
                  >
                    {mode === "login" ? (
                      <SignInCard
                        key={`login-${prefillEmail}`}
                        disabled={googleLoading}
                        initialEmail={prefillEmail}
                        onShake={cardShake.shake}
                        onDragonMood={setDragonMood}
                        onForgotPassword={(currentEmail) => {
                          setPrefillEmail(currentEmail);
                          setMode("forgot");
                        }}
                        onCompleteSession={handleCompleteSession}
                      />
                    ) : (
                      <SignUpCard
                        disabled={googleLoading}
                        onDragonMood={setDragonMood}
                        onScrollToField={handleScrollToField}
                        onCompleteSession={handleCompleteSession}
                      />
                    )}
                  </PeekingDragon>
                )}
              </View>

              {/* Google OAuth & quick mode switch footer */}
              {mode !== "forgot" && (
                <View style={styles.footer}>
                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>
                      {t("auth.orContinueWith")}
                    </Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <Pressable
                    role="button"
                    disabled={googleLoading}
                    onPress={() => {
                      void handleGooglePress();
                    }}
                    cssInterop={false}
                    style={({ pressed }) => [
                      styles.googleBtn,
                      pressed && styles.googleBtnPressed,
                    ]}
                  >
                    {googleLoading ? (
                      <ActivityIndicator
                        size="small"
                        color={LUCIAN_LIGHT.ink}
                      />
                    ) : (
                      <>
                        <GoogleIcon size={18} />
                        <Text style={styles.googleBtnText}>
                          {t("auth.actions.google")}
                        </Text>
                      </>
                    )}
                  </Pressable>

                  <View style={styles.switchPromptRow}>
                    <Text style={styles.switchPromptText}>
                      {mode === "login"
                        ? t("auth.switchPrompt.noAccount")
                        : t("auth.switchPrompt.haveAccount")}
                    </Text>
                    <Pressable
                      role="button"
                      hitSlop={8}
                      onPress={() =>
                        setMode(mode === "login" ? "register" : "login")
                      }
                    >
                      <Text style={styles.switchPromptLink}>
                        {mode === "login"
                          ? t("auth.tabs.register")
                          : t("auth.tabs.login")}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
      {__DEV__ && (
        <FlightPreviewButton
          busy={preview.stage === "form" || preview.stage === "flying"}
          onPress={preview.play}
        />
      )}
    </SafeAreaView>
  );
}

export function LoginScreen() {
  return <AuthScreen initialMode="login" />;
}

export function RegisterScreen() {
  return <AuthScreen initialMode="register" />;
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: LUCIAN_LIGHT.page,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 34,
    gap: 18,
  },
  topRow: {
    width: "100%",
    maxWidth: 360,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  topSpacer: {
    flex: 1,
  },
  switcherTrack: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    backgroundColor: LUCIAN_LIGHT.surface3,
    padding: 4,
    flexDirection: "row",
    position: "relative",
    borderWidth: 1,
    borderColor: LUCIAN_LIGHT.line,
  },
  switcherPill: {
    position: "absolute",
    top: 3,
    bottom: 3,
    left: 3,
    borderRadius: 999,
    backgroundColor: LUCIAN_LIGHT.surface,
    borderWidth: 1,
    borderColor: LUCIAN_LIGHT.line,
  },
  switcherTab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
  },
  switcherLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink2,
  },
  switcherLabelActive: {
    color: LUCIAN_LIGHT.ink,
    fontWeight: "800",
  },
  langBtn: {
    height: 44,
    paddingHorizontal: 13,
    borderRadius: 999,
    backgroundColor: LUCIAN_LIGHT.surface,
    borderWidth: 1,
    borderColor: LUCIAN_LIGHT.line,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  langBtnPressed: {
    backgroundColor: LUCIAN_LIGHT.surface2,
  },
  langBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: LUCIAN_LIGHT.ink,
  },
  cardStage: {
    width: "100%",
    alignItems: "center",
    // The dragon flies over what is below the card, too.
    zIndex: 1,
  },
  footer: {
    width: "100%",
    maxWidth: 360,
    gap: 12,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 6,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: LUCIAN_LIGHT.line2,
  },
  dividerText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink3,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  googleBtn: {
    height: 48,
    borderRadius: 16,
    backgroundColor: LUCIAN_LIGHT.surface,
    borderWidth: 1,
    borderColor: LUCIAN_LIGHT.line2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googleBtnPressed: {
    backgroundColor: LUCIAN_LIGHT.surface2,
    transform: [{ scale: 0.99 }],
  },
  googleBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: LUCIAN_LIGHT.ink,
  },
  switchPromptRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 2,
  },
  switchPromptText: {
    fontSize: 13,
    fontWeight: "500",
    color: LUCIAN_LIGHT.ink2,
  },
  switchPromptLink: {
    fontSize: 13,
    fontWeight: "800",
    color: LUCIAN_LIGHT.accent,
  },
});
