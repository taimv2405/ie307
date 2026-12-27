import { router } from "expo-router";
import { CheckCircle2, Clock3, Pause, Play, Timer } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AppState,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
} from "react-native";

import { LevelPicker } from "@/components/level-picker";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  type ActiveSession,
  type VocabularyGoal,
  GOAL_LIMIT,
  NOTE_LIMIT,
  recentEntries,
  remainingTime,
  SESSION_MS,
  useFocusStore,
  WORD_TARGET,
} from "@/lib/focus/focus-store";
import { toAppLanguage } from "@/lib/i18n";
import { formatDate } from "@/lib/i18n/format-date";
import { useLearningLevel } from "@/lib/learning/level";

function formatClock(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return [Math.floor(seconds / 60), seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

const inputStyle =
  "rounded-2xl border-2 border-outline bg-card px-4 py-3 text-base text-foreground";

function GoalText({ goal }: { goal: ActiveSession["goal"] }) {
  const { t } = useTranslation();
  if (typeof goal === "string")
    return <Text className="font-bold">{goal}</Text>;
  return (
    <View className="gap-1">
      <Text className="font-bold">
        {t("focus.wordGoal", { level: goal.level, target: WORD_TARGET })}
      </Text>
      <Text className="text-sm font-bold text-primary">
        {t("focus.progress", {
          count: goal.correctIds.length,
          target: WORD_TARGET,
        })}
      </Text>
    </View>
  );
}

function ReviewButton({
  goal,
  source,
}: {
  goal: VocabularyGoal;
  source: string;
}) {
  const { t } = useTranslation();
  if (!goal.missedIds?.length) return null;
  return (
    <Button
      variant="secondary"
      testID="focus-review"
      onPress={() =>
        router.push({
          pathname: "/study-quiz",
          params: { review: source, category: "vocab", level: goal.level },
        })
      }
    >
      <Text>
        {t("focus.review", {
          count: goal.missedIds.length,
          done: goal.reviewedIds?.length ?? 0,
        })}
      </Text>
    </Button>
  );
}

function SessionTimer({ session }: { session: ActiveSession }) {
  const { t } = useTranslation();
  const { pause, resume, finish, setNote, save } = useFocusStore(
    (s) => s.actions,
  );
  const vocab = typeof session.goal === "string" ? null : session.goal;
  const [now, setNow] = useState(Date.now);
  const remaining = remainingTime(session, now);
  const running = session.deadline !== null && remaining > 0;
  const finished = session.finishedAt !== null || remaining === 0;

  useEffect(() => {
    if (!running) return;
    const refresh = () => setNow(Date.now());
    refresh();
    const timer = setInterval(refresh, 250);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [running, session.deadline]);

  return (
    <View className="gap-5">
      <View className="items-center gap-3 rounded-3xl border-2 border-outline bg-card p-5">
        <Text className="text-center text-sm font-bold text-primary">
          {t(
            finished
              ? "focus.summary"
              : running
                ? "focus.running"
                : "focus.paused",
          )}
        </Text>
        <GoalText goal={session.goal} />
        <Text
          className="text-6xl font-extrabold text-primary"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {formatClock(finished ? SESSION_MS - remaining : remaining)}
        </Text>
        <View className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
          <View
            className="h-full rounded-full bg-primary"
            style={{ width: `${(1 - remaining / SESSION_MS) * 100}%` }}
          />
        </View>
        <Text className="text-center text-sm text-muted-foreground">
          {t(finished ? "focus.elapsed" : "focus.background")}
        </Text>
      </View>
      {finished ? (
        <View className="gap-3">
          {vocab && <ReviewButton goal={vocab} source="active" />}
          <Text className="font-bold">{t("focus.reflection")}</Text>
          <TextInput
            accessibilityLabel={t("focus.reflection")}
            className={inputStyle}
            multiline
            style={{ minHeight: 110, textAlignVertical: "top" }}
            maxLength={NOTE_LIMIT}
            value={session.note}
            onChangeText={setNote}
            placeholder={t("focus.noteHint")}
            testID="focus-note"
          />
          {vocab ? (
            <Button testID="focus-save" onPress={() => save(false)}>
              <Text>{t("focus.save")}</Text>
            </Button>
          ) : (
            <>
              <Text className="text-sm text-muted-foreground">
                {t("focus.selfReport")}
              </Text>
              <Button onPress={() => save(true)} testID="focus-complete">
                <Icon as={CheckCircle2} size={20} />
                <Text>{t("focus.complete")}</Text>
              </Button>
              <Button
                variant="outline"
                onPress={() => save(false)}
                testID="focus-incomplete"
              >
                <Text>{t("focus.incomplete")}</Text>
              </Button>
            </>
          )}
        </View>
      ) : (
        <View className="gap-3">
          {vocab && running && vocab.correctIds.length < WORD_TARGET && (
            <Button
              testID="focus-quiz"
              onPress={() =>
                router.push({
                  pathname: "/study-quiz",
                  params: { level: vocab.level, category: "vocab" },
                })
              }
            >
              <Text>{t("focus.quiz")}</Text>
            </Button>
          )}
          <Button
            variant={vocab && running ? "outline" : "default"}
            onPress={running ? pause : resume}
            testID="focus-toggle"
          >
            <Icon as={running ? Pause : Play} size={20} />
            <Text>{t(running ? "focus.pause" : "focus.resume")}</Text>
          </Button>
          <Button variant="outline" onPress={finish} testID="focus-finish">
            <Text>{t("focus.finish")}</Text>
          </Button>
        </View>
      )}
    </View>
  );
}

function SessionPlanner() {
  const { t, i18n } = useTranslation();
  const language = toAppLanguage(i18n.resolvedLanguage);
  const { journal, actions } = useFocusStore();
  const [level, setLevel] = useState(useLearningLevel());
  const [custom, setCustom] = useState(false);
  const [goal, setGoal] = useState("");
  const [today] = useState(Date.now);
  const entries = recentEntries(journal, today);
  const totalMs = entries.reduce((sum, entry) => sum + entry.elapsedMs, 0);
  const completed = entries.filter((entry) => entry.completed).length;

  return (
    <View className="gap-6">
      <View className="gap-4 rounded-3xl border-2 border-outline bg-card p-5">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-container">
            <Icon as={Timer} className="text-primary" size={26} />
          </View>
          <View className="flex-1">
            <Text className="text-xl font-extrabold">
              {t("focus.duration")}
            </Text>
            <Text className="text-sm text-muted-foreground">
              {t("focus.subtitle")}
            </Text>
          </View>
        </View>
        <View className="flex-row gap-2">
          <Button
            className="flex-1 px-2"
            variant={custom ? "outline" : "default"}
            onPress={() => setCustom(false)}
            testID="focus-vocab"
          >
            <Text className="text-sm">{t("focus.vocabulary")}</Text>
          </Button>
          <Button
            className="flex-1 px-2"
            variant={custom ? "default" : "outline"}
            onPress={() => setCustom(true)}
            testID="focus-custom"
          >
            <Text className="text-sm">{t("focus.custom")}</Text>
          </Button>
        </View>
        {custom ? (
          <View className="gap-2">
            <Text className="font-bold">{t("focus.goal")}</Text>
            <TextInput
              accessibilityLabel={t("focus.goal")}
              className={inputStyle}
              value={goal}
              onChangeText={setGoal}
              placeholder={t("focus.goalHint")}
              maxLength={GOAL_LIMIT}
              testID="focus-goal"
            />
          </View>
        ) : (
          <View className="gap-2">
            <LevelPicker
              value={level}
              onValueChange={setLevel}
              testIDPrefix="focus-level"
            />
            <Text className="font-bold">
              {t("focus.wordGoal", { level, target: WORD_TARGET })}
            </Text>
            <Text className="text-sm text-muted-foreground">
              {t("focus.rule")}
            </Text>
          </View>
        )}
        <Button
          disabled={custom && !goal.trim()}
          onPress={() => actions.start(custom ? goal : { level })}
          testID="focus-start"
        >
          <Icon as={Play} size={20} />
          <Text>{t("focus.start")}</Text>
        </Button>
      </View>

      <View className="gap-3">
        <Text role="heading" className="text-xl font-extrabold">
          {t("focus.journal")}
        </Text>
        {entries.length === 0 ? (
          <Text className="text-sm text-muted-foreground">
            {t("focus.empty")}
          </Text>
        ) : (
          <>
            <View className="flex-row gap-3">
              <View className="flex-1 gap-1 rounded-2xl bg-primary-container p-4">
                <Text className="text-sm text-primary-container-foreground">
                  {t("focus.time")}
                </Text>
                <Text className="text-2xl font-extrabold text-primary-container-foreground">
                  {formatClock(totalMs)}
                </Text>
              </View>
              <View className="flex-1 gap-1 rounded-2xl bg-success-container p-4">
                <Text className="text-sm text-success">{t("focus.done")}</Text>
                <Text className="text-2xl font-extrabold text-success">
                  {completed}/{entries.length}
                </Text>
              </View>
            </View>
            {entries.map((entry) => (
              <View
                key={entry.finishedAt}
                className="gap-2 rounded-2xl border-2 border-outline bg-card p-4"
              >
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-sm text-muted-foreground">
                    {formatDate(new Date(entry.finishedAt), language, {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <Icon
                      as={Clock3}
                      className="text-muted-foreground"
                      size={15}
                    />
                    <Text className="text-sm font-bold">
                      {formatClock(entry.elapsedMs)}
                    </Text>
                  </View>
                </View>
                <GoalText goal={entry.goal} />
                {typeof entry.goal !== "string" && (
                  <ReviewButton
                    goal={entry.goal}
                    source={String(entry.finishedAt)}
                  />
                )}
                {typeof entry.goal === "string" && (
                  <Text className="text-sm text-muted-foreground">
                    {t("focus.selfReport")}
                  </Text>
                )}
                {entry.note ? (
                  <Text className="text-sm text-muted-foreground">
                    {entry.note}
                  </Text>
                ) : null}
                {entry.completed ? (
                  <Text className="text-sm font-bold text-success">
                    {t("focus.done")}
                  </Text>
                ) : (
                  <Button
                    variant="outline"
                    onPress={() =>
                      actions.start(
                        typeof entry.goal === "string"
                          ? entry.goal
                          : { level: entry.goal.level },
                      )
                    }
                  >
                    <Text>{t("focus.continue")}</Text>
                  </Button>
                )}
              </View>
            ))}
          </>
        )}
      </View>
    </View>
  );
}

export function FocusScreen() {
  const active = useFocusStore((s) => s.active);
  return (
    <ScreenContainer className="bg-background">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="w-full max-w-xl self-center px-4 py-5"
          key={active ? "session" : "journal"}
        >
          {active ? <SessionTimer session={active} /> : <SessionPlanner />}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
