import {
  type ExamPaperSummary,
  type ExamQuestion,
  JLPT_LEVELS,
  JLPT_SECTIONS,
  type JlptLevel,
  type JlptSection,
} from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { router, useScrollToTop } from "expo-router";
import {
  AlertCircle,
  Award,
  BookA,
  BookOpenText,
  Calendar,
  ChevronRight,
  Clock,
  Headphones,
  Layers,
  type LucideIcon,
} from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
} from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { showErrorToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import {
  fetchExamAttempts,
  fetchExamPaperQuestions,
  fetchExamPapers,
  fetchExamQuestions,
} from "@/lib/exam/exam-api";
import {
  PASS_THRESHOLD_PERCENT,
  useActiveExamSessionStore,
  useExamProgressStore,
} from "@/lib/exam/exam-store";
import { useLearningPreferences } from "@/lib/learning/preferences";
import { cn } from "@/lib/utils";

import {
  buildMockExamQuestions,
  getMockTimeLimitSeconds,
  getQuestionById,
  getQuestionsByLevel,
  getQuestionsBySection,
  getSectionCounts,
} from "./data/question-bank";

const SECTION_META: Record<JlptSection, { icon: LucideIcon; jpLabel: string }> =
  {
    vocab: { icon: BookA, jpLabel: "文字・語彙" },
    grammar: { icon: Layers, jpLabel: "文法" },
    reading: { icon: BookOpenText, jpLabel: "読解" },
    listening: { icon: Headphones, jpLabel: "聴解" },
  };

const SKILL_PRACTICE_LIMIT = 15;
const QUICK_MOCK_QUOTA: Record<JlptSection, number> = {
  vocab: 6,
  grammar: 6,
  reading: 4,
  listening: 4,
};

function formatAttemptDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function sampleQuestions<T>(items: T[], count: number): T[] {
  if (items.length <= count) return [...items];
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j] as T;
    pool[j] = tmp as T;
  }
  return pool.slice(0, count);
}

export function ExamHubScreen() {
  const { t } = useTranslation();
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);

  const { level: targetLevel } = useLearningPreferences();
  const [picked, setPicked] = useState<{
    base: JlptLevel;
    level: JlptLevel;
  } | null>(null);
  const selectedLevel =
    picked?.base === targetLevel ? picked.level : targetLevel;

  const [loadingKey, setLoadingKey] = useState<string | null>(null);

  const papersQuery = useQuery({
    queryKey: ["examPapers", selectedLevel],
    queryFn: () => fetchExamPapers(selectedLevel),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const attemptsQuery = useQuery({
    queryKey: ["examAttempts", selectedLevel],
    queryFn: () => fetchExamAttempts(selectedLevel),
    staleTime: 30 * 1000,
    retry: 1,
  });

  const localAttempts = useExamProgressStore((s) => s.attempts);
  const localMistakeIds = useExamProgressStore((s) => s.mistakeIds);
  const startSession = useActiveExamSessionStore((s) => s.startSession);

  const dbPapers = papersQuery.data?.papers ?? [];
  const hasDbBank = dbPapers.length > 0;

  const fallbackQuestions = getQuestionsByLevel(selectedLevel);
  const sectionCounts = hasDbBank
    ? papersQuery.data!.sectionCounts
    : getSectionCounts(selectedLevel);
  const totalQuestionCount = hasDbBank
    ? papersQuery.data!.totalQuestions
    : fallbackQuestions.length;

  const quickMockCount = hasDbBank
    ? Math.min(20, totalQuestionCount)
    : fallbackQuestions.length;
  const quickMockMinutes = hasDbBank
    ? quickMockCount
    : Math.round(getMockTimeLimitSeconds(selectedLevel) / 60);

  const attempts =
    attemptsQuery.data && attemptsQuery.data.attempts.length > 0
      ? attemptsQuery.data.attempts
      : localAttempts.filter((a) => a.level === selectedLevel);

  const bestPercentage = attempts.reduce(
    (best, item) => Math.max(best, item.percentage),
    0,
  );

  const dbMistakeIds = attemptsQuery.data?.mistakeIds ?? [];
  const levelMistakeIds = hasDbBank
    ? dbMistakeIds
    : localMistakeIds.filter(
        (id) => getQuestionById(id)?.level === selectedLevel,
      );

  async function launchPaper(paper: ExamPaperSummary, timed: boolean) {
    if (loadingKey) return;
    setLoadingKey(`${paper.id}:${timed ? "mock" : "practice"}`);
    try {
      const { questions } = await fetchExamPaperQuestions(paper.id);
      if (questions.length === 0) {
        showErrorToast(t("exam.errors.emptyPaper"));
        return;
      }
      startSession({
        paperId: paper.id,
        paperTitle: paper.title,
        level: paper.level,
        mode: timed ? "mock" : "paper",
        questions,
        timeLimitSec: timed ? paper.timeLimitSec : null,
      });
      router.push("/exam-session");
    } catch {
      showErrorToast(t("exam.errors.loadFailed"));
    } finally {
      setLoadingKey(null);
    }
  }

  async function launchQuickMock() {
    if (loadingKey) return;
    if (!hasDbBank) {
      startSession({
        level: selectedLevel,
        mode: "mock",
        questions: buildMockExamQuestions(selectedLevel),
        timeLimitSec: getMockTimeLimitSeconds(selectedLevel),
      });
      router.push("/exam-session");
      return;
    }

    setLoadingKey("quick-mock");
    try {
      const { questions: all } = await fetchExamQuestions({
        level: selectedLevel,
      });
      const pickedQuestions: ExamQuestion[] = [];
      for (const sec of JLPT_SECTIONS) {
        const pool = all.filter((q) => q.section === sec);
        pickedQuestions.push(...sampleQuestions(pool, QUICK_MOCK_QUOTA[sec]));
      }
      if (pickedQuestions.length === 0) {
        showErrorToast(t("exam.errors.emptyPaper"));
        return;
      }
      startSession({
        paperTitle: t("exam.mock.title", { level: selectedLevel }),
        level: selectedLevel,
        mode: "mock",
        questions: pickedQuestions,
        timeLimitSec: pickedQuestions.length * 60,
      });
      router.push("/exam-session");
    } catch {
      showErrorToast(t("exam.errors.loadFailed"));
    } finally {
      setLoadingKey(null);
    }
  }

  async function launchSection(section: JlptSection) {
    if (loadingKey) return;
    if (!hasDbBank) {
      startSession({
        level: selectedLevel,
        mode: section,
        questions: getQuestionsBySection(selectedLevel, section),
        timeLimitSec: null,
      });
      router.push("/exam-session");
      return;
    }

    setLoadingKey(`section:${section}`);
    try {
      const { questions } = await fetchExamQuestions({
        level: selectedLevel,
        section,
      });
      const selected = sampleQuestions(questions, SKILL_PRACTICE_LIMIT);
      if (selected.length === 0) {
        showErrorToast(t("exam.errors.emptyPaper"));
        return;
      }
      startSession({
        level: selectedLevel,
        mode: section,
        questions: selected,
        timeLimitSec: null,
      });
      router.push("/exam-session");
    } catch {
      showErrorToast(t("exam.errors.loadFailed"));
    } finally {
      setLoadingKey(null);
    }
  }

  async function launchMistakes() {
    if (loadingKey || levelMistakeIds.length === 0) return;

    if (!hasDbBank) {
      const localQs = levelMistakeIds
        .map(getQuestionById)
        .filter((q): q is ExamQuestion => Boolean(q));
      if (localQs.length === 0) return;
      startSession({
        level: selectedLevel,
        mode: "mistakes",
        questions: localQs,
        timeLimitSec: null,
      });
      router.push("/exam-session");
      return;
    }

    setLoadingKey("mistakes");
    try {
      const { questions } = await fetchExamQuestions({
        level: selectedLevel,
        ids: levelMistakeIds.slice(0, 30),
      });
      if (questions.length === 0) return;
      startSession({
        level: selectedLevel,
        mode: "mistakes",
        questions,
        timeLimitSec: null,
      });
      router.push("/exam-session");
    } catch {
      showErrorToast(t("exam.errors.loadFailed"));
    } finally {
      setLoadingKey(null);
    }
  }

  return (
    <ScreenContainer edges={["top", "left", "right"]}>
      <ScrollView
        ref={scrollRef}
        contentContainerClassName="w-full max-w-xl gap-4 self-center px-4 pb-16 pt-4"
      >
        {/* Header */}
        <Text role="heading" className="text-3xl font-extrabold">
          {t("exam.title")}
        </Text>

        {/* JLPT Level Selector N5 -> N1 */}
        <View
          role="radiogroup"
          aria-label={t("exam.levelPickerLabel")}
          className="flex-row gap-1 rounded-2xl bg-primary-container p-1"
        >
          {JLPT_LEVELS.map((lvl) => {
            const active = lvl === selectedLevel;
            return (
              <Pressable
                key={lvl}
                role="radio"
                aria-checked={active}
                testID={`exam-level-${lvl}`}
                onPress={() => setPicked({ base: targetLevel, level: lvl })}
                className={cn(
                  "min-h-11 flex-1 items-center justify-center rounded-xl py-2",
                  active
                    ? "bg-card shadow-sm"
                    : "shadow-none active:opacity-75",
                )}
              >
                <Text
                  className={cn(
                    "text-sm font-extrabold",
                    active
                      ? "text-primary"
                      : "text-primary-container-foreground",
                  )}
                >
                  {lvl}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Level summary bar */}
        <View className="flex-row items-center justify-between gap-2 rounded-2xl border-2 border-outline bg-card px-4 py-3">
          <View className="min-w-0 flex-1 gap-0.5">
            <Text className="text-sm font-extrabold text-foreground">
              {t(`settings.learning.levels.${selectedLevel}`)}
            </Text>
            <Text className="text-xs text-muted-foreground" numberOfLines={1}>
              {hasDbBank
                ? t("exam.bankStatus.withPapers", {
                    papers: dbPapers.length,
                    questions: totalQuestionCount,
                  })
                : t("exam.bankStatus.questionOnly", {
                    questions: totalQuestionCount,
                  })}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <View className="items-center rounded-xl bg-primary-container px-2.5 py-1">
              <Text className="text-xs font-extrabold text-primary-container-foreground">
                {attempts.length > 0 ? `${bestPercentage}%` : "—"}
              </Text>
              <Text className="text-[10px] font-bold text-muted-foreground">
                {t("exam.stats.best")}
              </Text>
            </View>
            <View className="items-center rounded-xl bg-muted px-2.5 py-1">
              <Text className="text-xs font-extrabold text-foreground">
                {attempts.length}
              </Text>
              <Text className="text-[10px] font-bold text-muted-foreground">
                {t("exam.stats.attempts")}
              </Text>
            </View>
          </View>
        </View>

        {/* Hero Timed Mock Test Card */}
        <View className="gap-3.5 rounded-3xl border-2 border-primary/35 bg-card p-5">
          <Text className="text-xl font-extrabold text-foreground">
            {t("exam.mock.title", { level: selectedLevel })}
          </Text>

          <View className="flex-row flex-wrap gap-2">
            <View className="flex-row items-center gap-1 rounded-full bg-muted px-3 py-1">
              <Icon as={Award} size={13} className="text-primary" />
              <Text className="text-xs font-bold text-foreground">
                {t("exam.mock.questionCount", { count: quickMockCount })}
              </Text>
            </View>
            <View className="flex-row items-center gap-1 rounded-full bg-muted px-3 py-1">
              <Icon as={Clock} size={13} className="text-primary" />
              <Text className="text-xs font-bold text-foreground">
                {t("exam.mock.duration", { minutes: quickMockMinutes })}
              </Text>
            </View>
            <View className="rounded-full bg-success-container px-3 py-1">
              <Text className="text-xs font-bold text-success">
                {t("exam.mock.passRule", { percent: PASS_THRESHOLD_PERCENT })}
              </Text>
            </View>
          </View>

          <Button
            size="lg"
            testID="exam-start-mock"
            disabled={loadingKey !== null}
            onPress={() => void launchQuickMock()}
          >
            {loadingKey === "quick-mock" ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text className="text-base font-extrabold">
                {t("exam.mock.start")}
              </Text>
            )}
          </Button>
        </View>

        {/* Mistakes review banner */}
        {levelMistakeIds.length > 0 && (
          <Pressable
            role="button"
            testID="exam-review-mistakes"
            disabled={loadingKey !== null}
            onPress={() => void launchMistakes()}
            className="flex-row items-center justify-between gap-3 rounded-2xl border-2 border-destructive/30 bg-destructive-container px-4 py-3.5 active:opacity-80"
          >
            <View className="min-w-0 flex-1 flex-row items-center gap-3">
              <Icon as={AlertCircle} size={22} className="text-destructive" />
              <View className="min-w-0 flex-1">
                <Text className="text-sm font-extrabold text-destructive">
                  {t("exam.mistakes.title", {
                    count: levelMistakeIds.length,
                    level: selectedLevel,
                  })}
                </Text>
                <Text className="text-xs text-destructive/80">
                  {t("exam.mistakes.subtitle")}
                </Text>
              </View>
            </View>
            {loadingKey === "mistakes" ? (
              <ActivityIndicator />
            ) : (
              <Icon as={ChevronRight} size={20} className="text-destructive" />
            )}
          </Pressable>
        )}

        {/* Real Past Exam Papers by Year (from DB) */}
        {hasDbBank && (
          <View className="gap-2.5 pt-1">
            <View className="flex-row items-center justify-between">
              <Text className="text-lg font-extrabold">
                {t("exam.papersHeading", { level: selectedLevel })}
              </Text>
              <Text className="text-xs font-bold text-muted-foreground">
                {t("exam.papersCount", { count: dbPapers.length })}
              </Text>
            </View>

            <View className="gap-3">
              {dbPapers.map((paper) => {
                const isMockLoading = loadingKey === `${paper.id}:mock`;
                const isPracticeLoading = loadingKey === `${paper.id}:practice`;
                const yearBadge = paper.month
                  ? `${String(paper.month).padStart(2, "0")}/${paper.year}`
                  : String(paper.year);

                return (
                  <View
                    key={paper.id}
                    testID={`exam-paper-${paper.id}`}
                    className="gap-3 rounded-3xl border-2 border-outline bg-card p-4"
                  >
                    <View className="flex-row items-start justify-between gap-3">
                      <View className="min-w-0 flex-1 gap-0.5">
                        <Text className="text-base font-extrabold text-foreground">
                          {paper.title}
                        </Text>
                        <Text className="text-xs text-muted-foreground">
                          {paper.source}
                        </Text>
                      </View>
                      <View className="flex-row items-center gap-1 rounded-full bg-primary-container px-2.5 py-1">
                        <Icon
                          as={Calendar}
                          size={11}
                          className="text-primary-container-foreground"
                        />
                        <Text className="text-[11px] font-extrabold text-primary-container-foreground">
                          {yearBadge}
                        </Text>
                      </View>
                    </View>

                    {/* Section breakdown pills */}
                    <View className="flex-row flex-wrap gap-1.5">
                      <View className="rounded-full bg-muted px-2.5 py-0.5">
                        <Text className="text-[11px] font-extrabold text-foreground">
                          {t("exam.questionShort", {
                            count: paper.questionCount,
                          })}
                        </Text>
                      </View>
                      {JLPT_SECTIONS.filter(
                        (sec) => paper.sectionCounts[sec] > 0,
                      ).map((sec) => (
                        <View
                          key={sec}
                          className="rounded-full bg-muted/60 px-2.5 py-0.5"
                        >
                          <Text className="text-[11px] font-semibold text-muted-foreground">
                            {t(`exam.sections.${sec}.short`)}{" "}
                            {paper.sectionCounts[sec]}
                          </Text>
                        </View>
                      ))}
                    </View>

                    <View className="flex-row gap-2">
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1"
                        disabled={loadingKey !== null}
                        onPress={() => void launchPaper(paper, true)}
                      >
                        {isMockLoading ? (
                          <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                          <Text className="text-xs font-extrabold">
                            {t("exam.paperActions.timed")}
                          </Text>
                        )}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        disabled={loadingKey !== null}
                        onPress={() => void launchPaper(paper, false)}
                      >
                        {isPracticeLoading ? (
                          <ActivityIndicator size="small" />
                        ) : (
                          <Text className="text-xs font-extrabold">
                            {t("exam.paperActions.practice")}
                          </Text>
                        )}
                      </Button>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Practice by Skill (2x2 Grid) */}
        <View className="gap-2.5 pt-1">
          <Text className="text-lg font-extrabold">
            {t("exam.skillsHeading")}
          </Text>
          <View className="flex-row flex-wrap gap-3">
            {JLPT_SECTIONS.map((section) => {
              const meta = SECTION_META[section];
              const count = sectionCounts[section];
              const isBusy = loadingKey === `section:${section}`;
              return (
                <Pressable
                  key={section}
                  role="button"
                  testID={`exam-section-${section}`}
                  disabled={loadingKey !== null || count === 0}
                  onPress={() => void launchSection(section)}
                  style={{ width: "48%" }}
                  className={cn(
                    "grow gap-2.5 rounded-3xl border-2 border-outline bg-card p-4",
                    count > 0 ? "active:opacity-80" : "opacity-50",
                  )}
                >
                  <View className="flex-row items-center justify-between">
                    <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primary-container">
                      {isBusy ? (
                        <ActivityIndicator size="small" />
                      ) : (
                        <Icon
                          as={meta.icon}
                          size={20}
                          className="text-primary-container-foreground"
                        />
                      )}
                    </View>
                    <View className="rounded-full bg-muted px-2 py-0.5">
                      <Text className="text-[11px] font-extrabold text-muted-foreground">
                        {t("exam.questionShort", { count })}
                      </Text>
                    </View>
                  </View>

                  <View className="gap-0.5">
                    <Text className="text-base font-extrabold text-foreground">
                      {t(`exam.sections.${section}.title`)}
                    </Text>
                    <Text className="text-xs font-bold text-primary">
                      {meta.jpLabel}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Recent Exam History */}
        <View className="gap-2.5 pt-1">
          <Text className="text-lg font-extrabold">
            {t("exam.history.title")}
          </Text>
          {attempts.length === 0 ? (
            <View className="rounded-3xl border-2 border-outline bg-card p-5">
              <Text className="text-sm text-muted-foreground">
                {t("exam.history.empty")}
              </Text>
            </View>
          ) : (
            <View className="rounded-3xl border-2 border-outline bg-card px-4">
              {attempts.slice(0, 6).map((item, index) => (
                <View key={item.id}>
                  {index > 0 && <View className="h-px bg-border" />}
                  <View className="flex-row items-center justify-between gap-3 py-3.5">
                    <View className="min-w-0 flex-1 flex-row items-center gap-3">
                      <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary-container">
                        <Text className="text-xs font-black text-primary-container-foreground">
                          {item.level}
                        </Text>
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text className="text-sm font-bold" numberOfLines={1}>
                          {item.paperTitle || t(`exam.modes.${item.mode}`)}
                        </Text>
                        <Text className="text-xs text-muted-foreground">
                          {item.correct}/{item.total} ·{" "}
                          {formatAttemptDate(item.completedAt)}
                        </Text>
                      </View>
                    </View>
                    <View
                      className={cn(
                        "rounded-full px-2.5 py-1",
                        item.passed
                          ? "bg-success-container"
                          : "bg-destructive-container",
                      )}
                    >
                      <Text
                        className={cn(
                          "text-xs font-extrabold",
                          item.passed ? "text-success" : "text-destructive",
                        )}
                      >
                        {item.percentage}%
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
