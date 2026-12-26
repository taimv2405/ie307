import {
  type ExamPaperSummary,
  type ExamQuestion,
  JLPT_SECTIONS,
  type JlptLevel,
  type JlptSection,
} from "@ie307/contracts";
import { useQuery } from "@tanstack/react-query";
import { router, useScrollToTop } from "expo-router";
import {
  BookA,
  BookOpenText,
  ChevronRight,
  Headphones,
  Layers,
  type LucideIcon,
  Play,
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

import { LevelPicker } from "@/components/level-picker";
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

import { PaperCard } from "./components/paper-card";
import { ResultsCard } from "./components/results-card";
import { ScorePanel } from "./components/score-panel";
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

  const best =
    attempts.length > 0
      ? Math.max(...attempts.map(({ percentage }) => percentage))
      : null;
  const stats = [
    { label: t("exam.stats.attempts"), value: attempts.length },
    ...(hasDbBank
      ? [{ label: t("exam.stats.papers"), value: dbPapers.length }]
      : []),
    { label: t("exam.stats.questions"), value: totalQuestionCount },
  ];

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
        <View className="gap-1">
          <Text role="heading" className="text-3xl font-extrabold">
            {t("exam.title")}
          </Text>
          <Text className="font-bold text-muted-foreground">
            {t(`settings.learning.levels.${selectedLevel}`)}
          </Text>
        </View>

        <LevelPicker
          value={selectedLevel}
          testIDPrefix="exam-level"
          onValueChange={(level) => setPicked({ base: targetLevel, level })}
        />

        <ScorePanel best={best} stats={stats} />

        <ResultsCard attempts={attempts} />

        <View className="gap-3.5 rounded-3xl border-2 border-b-4 border-outline bg-card p-4">
          <View className="gap-0.5">
            <Text className="text-xl font-extrabold">
              {t("exam.mock.title", { level: selectedLevel })}
            </Text>
            <Text className="text-sm font-bold text-muted-foreground">
              {[
                t("exam.mock.questionCount", { count: quickMockCount }),
                t("exam.mock.duration", { minutes: quickMockMinutes }),
                t("exam.mock.passRule", { percent: PASS_THRESHOLD_PERCENT }),
              ].join(" · ")}
            </Text>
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
              <>
                <Icon as={Play} size={20} strokeWidth={2.5} />
                <Text className="text-lg font-extrabold">
                  {t("exam.mock.start")}
                </Text>
              </>
            )}
          </Button>
        </View>

        {levelMistakeIds.length > 0 && (
          <Pressable
            role="button"
            testID="exam-review-mistakes"
            disabled={loadingKey !== null}
            onPress={() => void launchMistakes()}
            className="flex-row items-center gap-4 rounded-3xl bg-warm-container p-4 active:opacity-80"
          >
            <Text
              aria-hidden
              maxFontSizeMultiplier={1.2}
              className="text-5xl font-black leading-[56px] text-warm"
            >
              {levelMistakeIds.length}
            </Text>
            <View className="min-w-0 flex-1 gap-0.5">
              <Text className="font-extrabold text-warm">
                {t("exam.mistakes.title", {
                  count: levelMistakeIds.length,
                  level: selectedLevel,
                })}
              </Text>
              <Text className="text-sm text-warm">
                {t("exam.mistakes.subtitle")}
              </Text>
            </View>
            {loadingKey === "mistakes" ? (
              <ActivityIndicator />
            ) : (
              <Icon as={ChevronRight} size={22} className="text-warm" />
            )}
          </Pressable>
        )}

        <View className="gap-2.5 pt-2">
          <Text className="text-lg font-extrabold">
            {t("exam.skillsHeading")}
          </Text>
          <View className="flex-row flex-wrap gap-3">
            {JLPT_SECTIONS.map((section) => {
              const meta = SECTION_META[section];
              const count = sectionCounts[section];
              return (
                <Pressable
                  key={section}
                  role="button"
                  testID={`exam-section-${section}`}
                  disabled={loadingKey !== null || count === 0}
                  onPress={() => void launchSection(section)}
                  style={{ width: "48%" }}
                  className={cn(
                    "grow gap-3 rounded-3xl border-2 border-b-4 border-outline bg-card p-4 active:opacity-80",
                    count === 0 && "opacity-50",
                  )}
                >
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary-container">
                    {loadingKey === `section:${section}` ? (
                      <ActivityIndicator size="small" />
                    ) : (
                      <Icon
                        as={meta.icon}
                        size={22}
                        className="text-primary-container-foreground"
                      />
                    )}
                  </View>
                  <View>
                    <Text className="font-extrabold">
                      {t(`exam.sections.${section}.title`)}
                    </Text>
                    <Text className="text-sm text-muted-foreground">
                      {meta.jpLabel}
                    </Text>
                    <Text className="text-sm font-extrabold text-primary">
                      {t("exam.questionShort", { count })}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {hasDbBank && (
          <View className="gap-3 pt-2">
            <Text className="text-lg font-extrabold">
              {t("exam.papersHeading", { level: selectedLevel })}
            </Text>
            {dbPapers.map((paper) => (
              <PaperCard
                key={paper.id}
                paper={paper}
                loading={
                  loadingKey === `${paper.id}:mock`
                    ? "timed"
                    : loadingKey === `${paper.id}:practice`
                      ? "practice"
                      : null
                }
                disabled={loadingKey !== null}
                onStart={(timed) => void launchPaper(paper, timed)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
