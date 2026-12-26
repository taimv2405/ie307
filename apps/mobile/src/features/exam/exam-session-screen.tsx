import type { ExamQuestion } from "@ie307/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import * as Speech from "expo-speech";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  LayoutGrid,
  Volume2,
  X,
} from "lucide-react-native";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BackHandler,
  type LayoutChangeEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";

import { AnswerOption, getAnswerState } from "@/components/answer-option";
import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { postExamAttempt } from "@/lib/exam/exam-api";
import {
  type ActiveExamSession,
  type ExamProgress,
  useActiveExamSessionStore,
  useExamDraftStore,
} from "@/lib/exam/exam-session";
import { useExamProgressStore } from "@/lib/exam/exam-store";
import { toAppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { ExamResultView } from "./components/exam-result-view";
import { LeaveExamDialog } from "./components/leave-exam-dialog";
import { ListeningPlayer } from "./components/listening-player";
import { PromptText } from "./components/prompt-text";
import { QuestionOverview } from "./components/question-overview";
import { formatDuration } from "./format";
import { useExamClock } from "./use-exam-clock";

/** Leaves room for the numbers before the current one. */
const PILLS_BEFORE = 96;

export function ExamSessionScreen() {
  const { t } = useTranslation();
  const session = useActiveExamSessionStore((s) => s.session);
  const progress = useActiveExamSessionStore((s) => s.progress);
  const clearSession = useActiveExamSessionStore((s) => s.clearSession);

  function handleExit() {
    void Speech.stop();
    clearSession();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/exam");
    }
  }

  if (!session || session.questions.length === 0) {
    return (
      <ScreenContainer edges={["top", "left", "right", "bottom"]}>
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text className="text-lg font-extrabold">
            {t("exam.session.noSession")}
          </Text>
          <Button onPress={handleExit}>
            <Text className="font-extrabold">{t("exam.result.backHub")}</Text>
          </Button>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ActiveExamSessionRunner
      key={session.id}
      session={session}
      progress={progress}
      onExit={handleExit}
    />
  );
}

type ActiveExamSessionRunnerProps = {
  session: ActiveExamSession;
  /** Where to start from. */
  progress: ExamProgress;
  onExit: () => void;
};

function ActiveExamSessionRunner({
  session,
  progress,
  onExit,
}: ActiveExamSessionRunnerProps) {
  const { t, i18n } = useTranslation();
  const appLang = toAppLanguage(i18n.resolvedLanguage);
  const queryClient = useQueryClient();
  const pronounce = usePronunciation();
  const startSession = useActiveExamSessionStore((s) => s.startSession);
  const recordResult = useExamProgressStore((s) => s.actions.recordResult);

  const { save: saveDraft, remove: removeDraft } = useExamDraftStore(
    (s) => s.actions,
  );

  const [index, setIndex] = useState(progress.index);
  const [answers, setAnswers] = useState(progress.answers);
  const [flaggedIds, setFlaggedIds] = useState(progress.flaggedIds);
  const [submitted, setSubmitted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isOverviewOpen, setIsOverviewOpen] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const submittedRef = useRef(false);
  const pillsRef = useRef<ScrollViewInstance>(null);
  /** How far along the row each question number is. */
  const pillPlaces = useRef<number[]>([]);

  const { remainingSec, getSpentSec } = useExamClock({
    startSec: progress.spentSec,
    limitSec: session.timeLimitSec,
    running: !submitted,
    onTimeUp: finishExam,
  });

  const isMock = session.mode === "mock";
  const answeredCount = Object.keys(answers).length;
  const hasAnswers = answeredCount > 0;

  function finishExam() {
    if (submittedRef.current) return;
    submittedRef.current = true;
    void Speech.stop();

    const durationSec = Math.max(1, getSpentSec());
    const isRight = (q: ExamQuestion) => answers[q.id] === q.correctIndex;
    const correctIds = session.questions.filter(isRight).map(({ id }) => id);
    const wrongIds = session.questions
      .filter((q) => !isRight(q))
      .map(({ id }) => id);
    const result = {
      paperId: session.paperId ?? null,
      level: session.level,
      mode: session.mode,
      correct: correctIds.length,
      total: session.questions.length,
      durationSec,
    };

    recordResult({
      ...result,
      paperTitle: session.paperTitle ?? null,
      wrongIds,
      correctIds,
    });
    void postExamAttempt({
      ...result,
      wrongQuestionIds: wrongIds,
      correctQuestionIds: correctIds,
    })
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: ["examAttempts"] });
      })
      .catch(() => {
        // Local store keeps the attempt if offline.
      });

    removeDraft(session.id);
    setElapsedSec(durationSec);
    setIsLeaving(false);
    setSubmitted(true);
  }

  function keepProgress() {
    saveDraft({
      session,
      progress: { index, answers, flaggedIds, spentSec: getSpentSec() },
    });
  }
  const keepChange = useEffectEvent(keepProgress);

  // Every change is kept, in case the system closes the app.
  useEffect(() => {
    if (!submitted && hasAnswers) {
      keepChange();
    }
  }, [answers, flaggedIds, index, submitted, hasAnswers]);

  function leave() {
    if (hasAnswers) {
      setIsLeaving(true);
    } else {
      onExit();
    }
  }

  const onHardwareBack = useEffectEvent(() => {
    if (submitted) {
      onExit();
    } else if (isOverviewOpen) {
      setIsOverviewOpen(false);
    } else {
      leave();
    }
    return true;
  });
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () =>
      onHardwareBack(),
    );
    return () => subscription.remove();
  }, []);

  // Cleanup TTS on leave
  useEffect(() => {
    return () => {
      void Speech.stop();
    };
  }, []);

  if (submitted) {
    return (
      <ScreenContainer edges={["top", "left", "right", "bottom"]}>
        <ExamResultView
          level={session.level}
          questions={session.questions}
          answers={answers}
          durationSec={elapsedSec}
          onRetryAll={() => {
            startSession({
              paperId: session.paperId ?? null,
              paperTitle: session.paperTitle ?? null,
              level: session.level,
              mode: session.mode,
              questions: session.questions,
              timeLimitSec: session.timeLimitSec,
            });
          }}
          onRetryMistakes={(wrongQuestions: ExamQuestion[]) => {
            startSession({
              level: session.level,
              mode: "mistakes",
              questions: wrongQuestions,
              timeLimitSec: null,
            });
          }}
          onExit={onExit}
        />
      </ScreenContainer>
    );
  }

  const question = session.questions[index];
  if (!question) return null;

  const total = session.questions.length;
  const pickedIndex = answers[question.id];
  const isAnswered = pickedIndex !== undefined;
  const revealFeedback = !isMock && isAnswered;
  // Reading the sentence out would give away how its kanji are read. A blank
  // in a passage has no sentence of its own.
  const canListen =
    question.section !== "listening" &&
    question.questionType !== "TEXT_GRAMMAR" &&
    (question.questionType !== "KANJI_READING" || revealFeedback);
  const flagged = flaggedIds.includes(question.id);
  const isLast = index === total - 1;
  const lowTime = remainingSec !== null && remainingSec <= 60;
  const explanation =
    appLang === "vi" ? question.explanationVi : question.explanationEn;

  function handlePickOption(optionIdx: number) {
    if (revealFeedback) return;
    setAnswers((prev) => ({ ...prev, [question.id]: optionIdx }));
  }

  function showPill(place: number, animated: boolean) {
    const x = (pillPlaces.current[place] ?? 0) - PILLS_BEFORE;
    pillsRef.current?.scrollTo({ x: Math.max(0, x), animated });
  }

  function goTo(next: number) {
    void Speech.stop();
    showPill(next, true);
    setIndex(next);
    setIsOverviewOpen(false);
  }

  function openOverview() {
    void Speech.stop();
    setIsOverviewOpen(true);
  }

  function handleGoNext() {
    if (!isLast) {
      goTo(index + 1);
    } else if (isMock) {
      openOverview();
    } else {
      finishExam();
    }
  }

  function toggleFlag() {
    setFlaggedIds((ids) =>
      flagged ? ids.filter((id) => id !== question.id) : [...ids, question.id],
    );
  }

  const progressPct = Math.round(((index + 1) / total) * 100);

  return (
    <ScreenContainer edges={["top", "left", "right", "bottom"]}>
      <View className="w-full max-w-xl flex-1 self-center">
        {/* Top bar */}
        <View className="gap-2.5 border-b border-border px-4 pb-3 pt-3">
          <View className="flex-row items-center justify-between gap-2">
            <Pressable
              role="button"
              testID="exam-close"
              aria-label={t("exam.session.close")}
              hitSlop={8}
              onPress={leave}
              className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-75"
            >
              <Icon as={X} size={18} className="text-foreground" />
            </Pressable>

            <View className="items-center">
              <Text
                className="text-xs font-extrabold text-primary"
                numberOfLines={1}
              >
                {session.paperTitle ||
                  `JLPT ${session.level} · ${t(`exam.modes.${session.mode}`)}`}
              </Text>
              <Text className="text-xs font-bold text-muted-foreground">
                {t("exam.session.questionProgress", {
                  current: index + 1,
                  total,
                })}
              </Text>
            </View>

            {remainingSec !== null ? (
              <View
                className={cn(
                  "flex-row items-center gap-1 rounded-full px-2.5 py-1",
                  lowTime ? "bg-destructive-container" : "bg-primary-container",
                )}
              >
                <Icon
                  as={Clock}
                  size={13}
                  className={
                    lowTime
                      ? "text-destructive"
                      : "text-primary-container-foreground"
                  }
                />
                <Text
                  testID="exam-timer"
                  className={cn(
                    "text-xs font-extrabold",
                    lowTime
                      ? "text-destructive"
                      : "text-primary-container-foreground",
                  )}
                >
                  {formatDuration(remainingSec)}
                </Text>
              </View>
            ) : (
              <View className="rounded-full bg-muted px-2.5 py-1">
                <Text className="text-xs font-extrabold text-muted-foreground">
                  {answeredCount}/{total}
                </Text>
              </View>
            )}
          </View>

          {/* Progress bar */}
          <View className="h-2 overflow-hidden rounded-full bg-muted">
            <View
              className="h-full rounded-full bg-primary"
              style={{ width: `${progressPct}%` }}
            />
          </View>

          {/* Mock mode question jump pills */}
          {isMock && (
            <View className="flex-row items-center gap-2">
              <Pressable
                role="button"
                testID="exam-open-overview"
                aria-label={t("exam.overview.title")}
                aria-expanded={isOverviewOpen}
                hitSlop={8}
                onPress={() =>
                  isOverviewOpen ? setIsOverviewOpen(false) : openOverview()
                }
                className="h-8 w-8 items-center justify-center rounded-xl bg-primary-container active:opacity-75"
              >
                <Icon
                  as={LayoutGrid}
                  size={16}
                  className="text-primary-container-foreground"
                />
              </Pressable>
              <ScrollView
                ref={pillsRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-1.5 py-0.5"
              >
                {session.questions.map((q, qIdx) => (
                  <QuestionPill
                    key={q.id}
                    number={qIdx + 1}
                    current={qIdx === index && !isOverviewOpen}
                    answered={answers[q.id] !== undefined}
                    flagged={flaggedIds.includes(q.id)}
                    onPress={() => goTo(qIdx)}
                    onLayout={({ nativeEvent }) => {
                      pillPlaces.current[qIdx] = nativeEvent.layout.x;
                      if (qIdx === index) showPill(qIdx, false);
                    }}
                  />
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {isOverviewOpen ? (
          <QuestionOverview
            questions={session.questions}
            answers={answers}
            flaggedIds={flaggedIds}
            onPick={goTo}
            onBack={() => setIsOverviewOpen(false)}
            onSubmit={finishExam}
          />
        ) : (
          <>
            {/* Scrollable question body */}
            <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-4">
              {/* Section & Paper badge */}
              <View className="flex-row items-center justify-between gap-2">
                <View className="rounded-full bg-primary-container px-3 py-1">
                  <Text className="text-xs font-extrabold text-primary-container-foreground">
                    {t(`exam.sections.${question.section}.title`)}
                  </Text>
                </View>
                <Text className="text-xs font-bold text-muted-foreground">
                  {question.paperLabel}
                </Text>
              </View>

              {/* Listening TTS Player */}
              {question.section === "listening" && question.audioText && (
                <ListeningPlayer
                  key={question.id}
                  audioText={question.audioText}
                  transcript={question.passage}
                  canRevealTranscript={revealFeedback}
                />
              )}

              {/* A listening question keeps its passage as the transcript */}
              {question.section !== "listening" && question.passage && (
                <View className="gap-2 rounded-2xl border-2 border-outline bg-muted/40 p-4">
                  <Text className="text-xs font-extrabold uppercase text-muted-foreground">
                    {t("exam.session.passageLabel")}
                  </Text>
                  <Text className="text-[15px] leading-7 text-foreground">
                    {question.passage}
                  </Text>
                </View>
              )}

              {/* Question prompt card */}
              <View className="gap-2.5 rounded-3xl border-2 border-outline bg-card p-5">
                <PromptText text={question.prompt} />
                <View className="flex-row flex-wrap gap-2">
                  {canListen && (
                    <Pressable
                      role="button"
                      onPress={() =>
                        void pronounce(
                          question.prompt.replace(/[【】（）]/g, ""),
                        )
                      }
                      className="flex-row items-center gap-1.5 rounded-full bg-muted px-3 py-1 active:opacity-75"
                    >
                      <Icon as={Volume2} size={14} className="text-primary" />
                      <Text className="text-xs font-bold text-primary">
                        {t("exam.session.listenPrompt")}
                      </Text>
                    </Pressable>
                  )}
                  {isMock && (
                    <Pressable
                      role="switch"
                      testID="exam-flag"
                      aria-checked={flagged}
                      aria-label={t("exam.session.flag")}
                      hitSlop={8}
                      onPress={toggleFlag}
                      className={cn(
                        "flex-row items-center gap-1.5 rounded-full px-3 py-1 active:opacity-75",
                        flagged ? "bg-warm-container" : "bg-muted",
                      )}
                    >
                      <Icon
                        as={Flag}
                        size={14}
                        className={
                          flagged ? "text-warm" : "text-muted-foreground"
                        }
                      />
                      <Text
                        className={cn(
                          "text-xs font-bold",
                          flagged ? "text-warm" : "text-muted-foreground",
                        )}
                      >
                        {flagged
                          ? t("exam.session.flagged")
                          : t("exam.session.flag")}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>

              {/* 4 Options */}
              <View className="gap-2.5">
                {question.options.map((option, optIdx) => (
                  <AnswerOption
                    key={`${question.id}-opt-${optIdx}`}
                    index={optIdx}
                    text={option}
                    state={getAnswerState(
                      optIdx,
                      pickedIndex,
                      revealFeedback ? question.correctIndex : undefined,
                    )}
                    testID={`exam-option-${optIdx}`}
                    disabled={revealFeedback}
                    onPress={() => handlePickOption(optIdx)}
                  />
                ))}
              </View>

              {/* Instant explanation card (Practice / Skill / Mistakes modes) */}
              {revealFeedback && (
                <View
                  testID="exam-explanation"
                  className="gap-2 rounded-2xl border-2 border-outline bg-muted/50 p-4"
                >
                  <Text className="text-xs font-extrabold uppercase text-primary">
                    {t("exam.session.explanation")}
                  </Text>
                  {question.furigana && (
                    <Text className="text-xs font-semibold text-muted-foreground">
                      {question.furigana}
                    </Text>
                  )}
                  <Text className="text-sm leading-6 text-foreground">
                    {explanation}
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* Bottom controls */}
            <View className="flex-row items-center gap-2.5 border-t border-border bg-background px-4 py-3">
              {index > 0 && (
                <Button
                  variant="outline"
                  className="flex-row items-center gap-1 px-4"
                  onPress={() => goTo(index - 1)}
                >
                  <Icon
                    as={ChevronLeft}
                    size={18}
                    className="text-foreground"
                  />
                  <Text className="font-bold">{t("exam.session.prev")}</Text>
                </Button>
              )}
              <Button
                className="flex-1 flex-row items-center justify-center gap-1"
                testID={isLast ? "exam-finish-questions" : "exam-next"}
                disabled={!isMock && !isAnswered}
                onPress={handleGoNext}
              >
                <Text className="font-extrabold">
                  {!isLast
                    ? t("exam.session.next")
                    : isMock
                      ? t("exam.session.submitCount", {
                          answered: answeredCount,
                          total,
                        })
                      : t("exam.session.viewResult")}
                </Text>
                {!isLast && (
                  <Icon
                    as={ChevronRight}
                    size={18}
                    className="text-primary-foreground"
                  />
                )}
              </Button>
            </View>
          </>
        )}
      </View>
      {isLeaving && (
        <LeaveExamDialog
          timed={session.timeLimitSec !== null}
          onStay={() => setIsLeaving(false)}
          onSave={() => {
            keepProgress();
            onExit();
          }}
          onDiscard={() => {
            removeDraft(session.id);
            onExit();
          }}
        />
      )}
    </ScreenContainer>
  );
}

function QuestionPill({
  number,
  current,
  answered,
  flagged,
  onPress,
  onLayout,
}: {
  number: number;
  current: boolean;
  answered: boolean;
  flagged: boolean;
  onPress: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
}) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      onLayout={onLayout}
      className={cn(
        "h-8 min-w-8 items-center justify-center rounded-full border-2 px-1.5",
        current ? "bg-primary" : answered ? "bg-primary-container" : "bg-muted",
        flagged ? "border-warm" : "border-transparent",
      )}
    >
      <Text
        className={cn(
          "text-xs font-extrabold",
          current
            ? "text-primary-foreground"
            : answered
              ? "text-primary-container-foreground"
              : "text-muted-foreground",
        )}
      >
        {number}
      </Text>
    </Pressable>
  );
}
