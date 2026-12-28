import { writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { AiModule, AiOutputError, AiService } from "@nestjs/ai";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { ThrottlerModule } from "@nestjs/throttler";
import {
  createAiOptions,
  createGoogle,
  GEMINI_MODELS,
  thinking,
  type ThinkingLevel,
} from "../../../config/ai.config.js";
import { DatabaseModule } from "../../../database/database.module.js";
import { DictionaryModule } from "../../../dictionary/dictionary.module.js";
import { DictionaryService } from "../../../dictionary/dictionary.service.js";
import { parseMarkedText } from "../../../today/phrases/marked-text.js";
import { getLookupInstructions, getLookupPrompt } from "../instructions.js";
import {
  type FoundMeaning,
  meaningDraftSchema,
  readMeaningDraft,
} from "../meaning-draft.js";
import { LOOKUP_CASES, type LookupCase } from "./cases.js";

const REQUEST_GAP_MS = 4200;
const TIMEOUT_MS = 20_000;

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AiModule.forRootAsync({
      inject: [ConfigService],
      useFactory: createAiOptions,
    }),
    ThrottlerModule.forRoot(),
    DatabaseModule,
    DictionaryModule,
  ],
})
class EvalModule {}

type Result = {
  model: string;
  level: string;
  group: string;
  marked: string;
  ms: number;
  headword: string | null;
  found: FoundMeaning | null;
  error: string | null;
  isWordRight: boolean;
  isMeaningRight: boolean;
};

async function getTarget(
  dictionary: DictionaryService,
  { marked, headword }: LookupCase,
) {
  const { text, spans } = parseMarkedText(marked);
  const [span] = spans;
  const { tokens } = await dictionary.read(0, text);
  const token = tokens.find(({ start }) => start === span.start);
  const surface = token?.pieces.map((piece) => piece.text).join("");
  if (!token || surface !== text.slice(span.start, span.end)) {
    throw new Error(`The dictionary splits "${marked}" in another way`);
  }
  const { words } = token;
  if (headword && !words.some((word) => word.headword === headword)) {
    const found = words.map((word) => word.headword).join(", ");
    throw new Error(`"${marked}" has ${found}, without ${headword}`);
  }
  return { text, span, words };
}

type Target = Awaited<ReturnType<typeof getTarget>>;

async function evaluate(
  ai: AiService,
  google: ReturnType<typeof createGoogle>,
  model: string,
  level: ThinkingLevel,
  item: LookupCase,
  { text, span, words }: Target,
): Promise<Result> {
  const startedAt = performance.now();
  let found: FoundMeaning | null = null;
  let error: string | null = null;
  try {
    const { object } = await ai.generateObject({
      model: google(model),
      schema: meaningDraftSchema,
      instructions: getLookupInstructions("vi"),
      prompt: getLookupPrompt(text, span, words),
      providerOptions: thinking(level),
      timeout: TIMEOUT_MS,
      retry: false,
    });
    found = readMeaningDraft(object, words);
    error = found ? null : `unusable: ${JSON.stringify(object)}`;
  } catch (cause) {
    error =
      cause instanceof AiOutputError
        ? `not an object: ${cause.text}`
        : String(cause);
  }
  const headword =
    words.find(({ phraseId }) => phraseId === found?.phraseId)?.headword ??
    null;
  const meaning = found?.meaning.toLowerCase();
  return {
    model,
    level,
    group: item.group,
    marked: item.marked,
    ms: Math.round(performance.now() - startedAt),
    headword,
    found,
    error,
    isWordRight: found !== null && headword === item.headword,
    isMeaningRight: item.meanings.some((expected) =>
      meaning?.includes(expected),
    ),
  };
}

function summarize(results: Result[]) {
  const times = results
    .filter(({ found }) => found)
    .map(({ ms }) => ms)
    .sort((a, b) => a - b);
  const count = (test: (result: Result) => boolean) =>
    `${results.filter(test).length}/${results.length}`;
  return {
    word: count((result) => result.isWordRight),
    meaning: count((result) => result.isMeaningRight),
    failed: count((result) => result.error !== null),
    medianMs: times[Math.floor(times.length / 2)],
    maxMs: times.at(-1),
  };
}

function groupByConfig(results: Result[]) {
  const nameOf = ({ model, level }: Result) => `${model} · ${level}`;
  return [...new Set(results.map(nameOf))].map(
    (name) =>
      [name, results.filter((result) => nameOf(result) === name)] as const,
  );
}

function toRow(cells: (string | number | undefined)[]) {
  return `| ${cells.map((cell) => cell ?? "–").join(" | ")} |`;
}

function toMarkdown(results: Result[]) {
  const configs = groupByConfig(results);
  const mark = (isRight: boolean) => (isRight ? "✓" : "✗");
  const summary = configs.map(([name, group]) =>
    toRow([name, ...Object.values(summarize(group))]),
  );
  const details = configs.flatMap(([name, group]) => [
    `## ${name}`,
    "",
    "| Nhóm | Câu | Mục từ | Nghĩa | Bản dịch | Mục từ | Nghĩa | ms |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...group.map(({ found, ...item }) =>
      toRow([
        item.group,
        item.marked,
        item.headword ?? undefined,
        found?.meaning ?? item.error ?? undefined,
        found?.translation,
        mark(item.isWordRight),
        mark(item.isMeaningRight),
        item.ms,
      ]),
    ),
    "",
  ]);
  return [
    "# Kết quả thử tra từ bằng AI",
    "",
    "| Model · mức suy nghĩ | Đúng mục từ | Đúng nghĩa | Lỗi | Trung vị (ms) | Lâu nhất (ms) |",
    "| --- | --- | --- | --- | --- | --- |",
    ...summary,
    "",
    ...details,
  ].join("\n");
}

async function main() {
  const { values } = parseArgs({
    options: {
      models: { type: "string", default: GEMINI_MODELS.join(",") },
      levels: { type: "string", default: "minimal" },
      out: { type: "string" },
      json: { type: "string" },
    },
  });
  const levels = values.levels.split(",") as ThinkingLevel[];

  const app = await NestFactory.createApplicationContext(EvalModule, {
    logger: ["error"],
  });
  const ai = app.get(AiService);
  const google = createGoogle(app.get(ConfigService));
  const dictionary = app.get(DictionaryService);
  const cases = await Promise.all(
    LOOKUP_CASES.map(async (item) => ({
      item,
      target: await getTarget(dictionary, item),
    })),
  );

  const perModel = await Promise.all(
    values.models.split(",").map(async (model) => {
      const pending: Promise<Result>[] = [];
      for (const level of levels) {
        for (const { item, target } of cases) {
          pending.push(evaluate(ai, google, model, level, item, target));
          await sleep(REQUEST_GAP_MS);
        }
      }
      return Promise.all(pending);
    }),
  );
  const results = perModel.flat();

  console.table(
    Object.fromEntries(
      groupByConfig(results).map(([name, group]) => [name, summarize(group)]),
    ),
  );
  if (values.out) {
    await writeFile(values.out, toMarkdown(results));
  }
  if (values.json) {
    await writeFile(values.json, JSON.stringify(results, null, 2));
  }
  await app.close();
}

await main();
