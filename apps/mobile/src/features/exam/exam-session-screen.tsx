import type { ExamQuestion } from "@ie307/contracts";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import * as Speech from "expo-speech";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Volume2,
  X,
  XCircle,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { usePronunciation } from "@/hooks/use-pronunciation";
import { postExamAttempt } from "@/lib/exam/exam-api";
import {
  type ActiveExamSession,
  useActiveExamSessionStore,
  useExamProgressStore,
} from "@/lib/exam/exam-store";
import { toAppLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import { ExamResultView } from "./components/exam-result-view";
import { ListeningPlayer } from "./components/listening-player";
import { PromptText } from "./components/prompt-text";

const OPTION_LABELS = ["A", "B", "C", "D"] as const;

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function ExamSessionScreen() {
  const { t } = useTranslation();
  const session = useActiveExamSessionStore((s) => s.session);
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
      onExit={handleExit}
    />
  );
}

type ActiveExamSessionRunnerProps = {
  session: ActiveExamSession;
  onExit: () => void;
};

function ActiveExamSessionRunner({
  session,
  onExit,
}: ActiveExamSessionRunnerProps) {
  const { t, i18n } = useTranslation();
  const appLang = toAppLanguage(i18n.resolvedLanguage);
  const queryClient = useQueryClient();
  const pronounce = usePronunciation();
  const startSession = useActiveExamSessionStore((s) => s.startSession);
  const recordResult = useExamProgressStore((s) => s.actions.recordResult);

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [remainingSec, setRemainingSec] = useState<number | null>(
    session.timeLimitSec,
  );

  const submittedRef = useRef(false);
  const answersRef = useRef<Record<string, number>>({});
  const remainingRef = useRef<number | null>(session.timeLimitSec);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const isMock = session.mode === "mock";

  const finishExam = useCallback(
    (finalAnswers: Record<string, number>) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      void Speech.stop();

      const duration = Math.max(
        1,
        Math.round((Date.now() - session.startedAt) / 1000),
      );
      const wrongIds: string[] = [];
      const correctIds: string[] = [];
      for (const q of session.questions) {
        if (finalAnswers[q.id] === q.correctIndex) {
          correctIds.push(q.id);
        } else {
          wrongIds.push(q.id);
        }
      }

      recordResult({
        paperId: session.paperId ?? null,
        paperTitle: session.paperTitle ?? null,
        level: session.level,
        mode: session.mode,
        correct: correctIds.length,
        total: session.questions.length,
        durationSec: duration,
        wrongIds,
        correctIds,
      });

      void postExamAttempt({
        paperId: session.paperId ?? null,
        level: session.level,
        mode: session.mode,
        correct: correctIds.length,
        total: session.questions.length,
        durationSec: duration,
        wrongQuestionIds: wrongIds,
        correctQuestionIds: correctIds,
      })
        .then(() => {
          void queryClient.invalidateQueries({ queryKey: ["examAttempts"] });
        })
        .catch(() => {
          // Local store keeps the attempt if offline.
        });

      setElapsedSec(duration);
      setSubmitted(true);
    },
    [queryClient, recordResult, session],
  );

  // Countdown timer for timed mock exams
  useEffect(() => {
    if (session.timeLimitSec === null || submitted) return;
    const timer = setInterval(() => {
      const current = remainingRef.current;
      if (current === null) return;
      const next = current - 1;
      remainingRef.current = next;
      setRemainingSec(next);
      if (next <= 0) {
        clearInterval(timer);
        finishExam(answersRef.current);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [finishExam, session.timeLimitSec, submitted]);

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
  const answeredCount = Object.keys(answers).length;
  const isLast = index === total - 1;
  const lowTime = remainingSec !== null && remainingSec <= 60;
  const explanation =
    appLang === "vi" ? question.explanationVi : question.explanationEn;

  function handlePickOption(optionIdx: number) {
    if (revealFeedback) return;
    setAnswers((prev) => ({ ...prev, [question.id]: optionIdx }));
  }

  function handleGoNext() {
    void Speech.stop();
    if (isLast) {
      finishExam(answers);
    } else {
      setIndex((i) => Math.min(total - 1, i + 1));
    }
  }

  function handleGoPrev() {
    void Speech.stop();
    setIndex((i) => Math.max(0, i - 1));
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
              onPress={onExit}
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
                  {formatTimer(remainingSec)}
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
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-1.5 py-0.5"
            >
              {session.questions.map((q, qIdx) => {
                const isCurrent = qIdx === index;
                const hasAnswer = answers[q.id] !== undefined;
                return (
                  <Pressable
                    key={q.id}
                    role="button"
                    onPress={() => {
                      void Speech.stop();
                      setIndex(qIdx);
                    }}
                    className={cn(
                      "h-7 min-w-7 items-center justify-center rounded-full px-2",
                      isCurrent
                        ? "bg-primary"
                        : hasAnswer
                          ? "bg-primary-container"
                          : "bg-muted",
                    )}
                  >
                    <Text
                      className={cn(
                        "text-xs font-extrabold",
                        isCurrent
                          ? "text-primary-foreground"
                          : hasAnswer
                            ? "text-primary-container-foreground"
                            : "text-muted-foreground",
                      )}
                    >
                      {qIdx + 1}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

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

          {/* Reading passage */}
          {question.section === "reading" && question.passage && (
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
            {question.section !== "listening" && (
              <Pressable
                role="button"
                onPress={() =>
                  void pronounce(question.prompt.replace(/[【】（）]/g, ""))
                }
                className="flex-row items-center gap-1.5 self-start rounded-full bg-muted px-3 py-1 active:opacity-75"
              >
                <Icon as={Volume2} size={14} className="text-primary" />
                <Text className="text-xs font-bold text-primary">
                  {t("exam.session.listenPrompt")}
                </Text>
              </Pressable>
            )}
          </View>

          {/* 4 Options */}
          <View className="gap-2.5">
            {question.options.map((option, optIdx) => {
              const selected = pickedIndex === optIdx;
              const isCorrectOption = optIdx === question.correctIndex;

              let borderClass = "border-outline bg-card";
              let badgeBgClass = "bg-muted";
              let badgeTextClass = "text-muted-foreground";
              let textClass = "text-card-foreground";

              if (revealFeedback) {
                if (isCorrectOption) {
                  borderClass = "border-success bg-success-container";
                  badgeBgClass = "bg-success";
                  badgeTextClass = "text-white";
                  textClass = "text-success";
                } else if (selected && !isCorrectOption) {
                  borderClass = "border-destructive bg-destructive-container";
                  badgeBgClass = "bg-destructive";
                  badgeTextClass = "text-white";
                  textClass = "text-destructive";
                }
              } else if (selected) {
                borderClass = "border-primary bg-primary-container";
                badgeBgClass = "bg-primary";
                badgeTextClass = "text-primary-foreground";
                textClass = "text-primary-container-foreground";
              }

              return (
                <Pressable
                  key={`${question.id}-opt-${optIdx}`}
                  role="button"
                  testID={`exam-option-${optIdx}`}
                  disabled={revealFeedback}
                  onPress={() => handlePickOption(optIdx)}
                  className={cn(
                    "flex-row items-center gap-3 rounded-2xl border-2 px-4 py-3.5",
                    !revealFeedback && "active:opacity-80",
                    borderClass,
                  )}
                >
                  <View
                    className={cn(
                      "h-7 w-7 items-center justify-center rounded-full",
                      badgeBgClass,
                    )}
                  >
                    <Text className={cn("text-xs font-black", badgeTextClass)}>
                      {OPTION_LABELS[optIdx]}
                    </Text>
                  </View>

                  <Text
                    className={cn(
                      "flex-1 text-base font-bold leading-6",
                      textClass,
                    )}
                  >
                    {option}
                  </Text>

                  {revealFeedback && isCorrectOption && (
                    <Icon
                      as={CheckCircle2}
                      size={20}
                      className="text-success"
                    />
                  )}
                  {revealFeedback && selected && !isCorrectOption && (
                    <Icon as={XCircle} size={20} className="text-destructive" />
                  )}
                </Pressable>
              );
            })}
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
              onPress={handleGoPrev}
            >
              <Icon as={ChevronLeft} size={18} className="text-foreground" />
              <Text className="font-bold">{t("exam.session.prev")}</Text>
            </Button>
          )}

          {isMock ? (
            <>
              {!isLast ? (
                <Button
                  className="flex-1 flex-row items-center justify-center gap-1"
                  onPress={handleGoNext}
                >
                  <Text className="font-extrabold">
                    {t("exam.session.next")}
                  </Text>
                  <Icon
                    as={ChevronRight}
                    size={18}
                    className="text-primary-foreground"
                  />
                </Button>
              ) : (
                <Button
                  className="flex-1"
                  testID="exam-submit"
                  onPress={() => finishExam(answers)}
                >
                  <Text className="font-extrabold">
                    {t("exam.session.submitCount", {
                      answered: answeredCount,
                      total,
                    })}
                  </Text>
                </Button>
              )}
            </>
          ) : (
            <Button
              className="flex-1 flex-row items-center justify-center gap-1"
              testID={isLast ? "exam-submit" : "exam-next"}
              disabled={!isAnswered}
              onPress={handleGoNext}
            >
              <Text className="font-extrabold">
                {isLast ? t("exam.session.viewResult") : t("exam.session.next")}
              </Text>
              {!isLast && (
                <Icon
                  as={ChevronRight}
                  size={18}
                  className="text-primary-foreground"
                />
              )}
            </Button>
          )}
        </View>
      </View>
    </ScreenContainer>
  );
}
