import { writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { splitWords } from "@ie307/contracts";
import { AiModule, AiOutputError, AiService } from "@nestjs/ai";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import {
  createAiOptions,
  createGoogle,
  GEMINI_MODELS,
  thinking,
  type ThinkingLevel,
} from "../../../config/ai.config.js";
import { parseMarkedText } from "../../../today/phrases/marked-text.js";
import { getLookupPrompt, LOOKUP_INSTRUCTIONS } from "../instructions.js";
import {
  type FoundPhrase,
  phraseDraftSchema,
  readPhraseDraft,
} from "../phrase-draft.js";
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
  ],
})
class EvalModule {}

type Result = {
  model: string;
  level: string;
  group: string;
  isHeldOut: boolean;
  sentence: string;
  tap: string;
  ms: number;
  phrase: FoundPhrase | null;
  error: string | null;
  isPhraseRight: boolean;
  isMeaningRight: boolean;
  isIpaRight: boolean;
};

function normalizeIpa(ipa: string) {
  return ipa
    .normalize("NFD")
    .replace(/[/ˈˌː.()]|\p{M}/gu, "")
    .replace(/ʧ/g, "tʃ")
    .replace(/ʤ/g, "dʒ")
    .replace(/[gɡ]/g, "ɡ")
    .replace(/r/g, "ɹ")
    .replace(/ɾ/g, "t")
    .replace(/ɜɹ|ɜ/g, "ɝ")
    .replace(/əɹ(?![aeiouæɑɔəɛɪʊʌ])/g, "ɚ")
    .replace(/e(?!ɪ)/g, "ɛ")
    .replace(/\s/g, "");
}

function getTarget({ marked, tap, optional = [] }: LookupCase) {
  const { text, spans } = parseMarkedText(marked);
  const words = splitWords(text);
  const texts = words.map(({ start, end }) => text.slice(start, end));
  const required = words.flatMap(({ start, end }, index) =>
    spans.some((span) => start >= span.start && end <= span.end) ? index : [],
  );
  const allowed = texts.flatMap((word, index) =>
    optional.includes(word) ? index : [],
  );
  const tapIndex = required.find((index) => texts[index] === tap);
  if (tapIndex === undefined) {
    throw new Error(`"${tap}" is not marked in "${marked}"`);
  }
  return { text, words, required, allowed, tapIndex };
}

async function evaluate(
  ai: AiService,
  google: ReturnType<typeof createGoogle>,
  model: string,
  level: ThinkingLevel,
  item: LookupCase,
): Promise<Result> {
  const { text, words, required, allowed, tapIndex } = getTarget(item);
  const startedAt = performance.now();
  let phrase: FoundPhrase | null = null;
  let error: string | null = null;
  try {
    const { object } = await ai.generateObject({
      model: google(model),
      schema: phraseDraftSchema,
      instructions: LOOKUP_INSTRUCTIONS,
      prompt: getLookupPrompt(text, words, tapIndex),
      providerOptions: thinking(level),
      timeout: TIMEOUT_MS,
      retry: false,
    });
    phrase = readPhraseDraft(object, words.length, tapIndex);
    error = phrase ? null : `unusable: ${JSON.stringify(object)}`;
  } catch (cause) {
    error =
      cause instanceof AiOutputError
        ? `not an object: ${cause.text}`
        : String(cause);
  }
  const ms = Math.round(performance.now() - startedAt);

  const indexes = phrase?.wordIndexes ?? [];
  const isPhraseRight =
    phrase !== null &&
    required.every((index) => indexes.includes(index)) &&
    indexes.every((index) => [...required, ...allowed].includes(index)) &&
    item.headwords.some(
      (headword) => headword.toLowerCase() === phrase.headword.toLowerCase(),
    );
  const meaning = phrase?.meaning?.toLowerCase() ?? null;
  const isMeaningRight =
    phrase !== null &&
    (item.isName
      ? meaning === null
      : item.meanings.some((expected) => meaning?.includes(expected)));
  const ipa = phrase?.pronunciation ? normalizeIpa(phrase.pronunciation) : "";
  return {
    model,
    level,
    group: item.group,
    isHeldOut: item.isHeldOut ?? false,
    sentence: text,
    tap: item.tap,
    ms,
    phrase,
    error,
    isPhraseRight,
    isMeaningRight,
    isIpaRight: item.ipa.some((expected) => normalizeIpa(expected) === ipa),
  };
}

function summarize(results: Result[]) {
  const times = results
    .filter(({ phrase }) => phrase)
    .map(({ ms }) => ms)
    .sort((a, b) => a - b);
  const count = (test: (result: Result) => boolean) =>
    `${results.filter(test).length}/${results.length}`;
  return {
    phrase: count((result) => result.isPhraseRight),
    meaning: count((result) => result.isMeaningRight),
    ipa: count((result) => result.isIpaRight),
    failed: count((result) => result.error !== null),
    over10s: count((result) => result.ms > 10_000),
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
    "| Nhóm | Câu | Chạm | Kết quả | IPA | Nghĩa | Bản dịch | Cụm | Nghĩa | IPA | ms |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...group.map(({ phrase, ...item }) =>
      toRow([
        item.group,
        item.sentence,
        item.tap,
        phrase?.headword ?? "Lỗi",
        phrase?.pronunciation ?? undefined,
        phrase ? (phrase.meaning ?? "Tên riêng") : undefined,
        phrase?.translation,
        mark(item.isPhraseRight),
        mark(item.isMeaningRight),
        mark(item.isIpaRight),
        item.ms,
      ]),
    ),
    "",
  ]);
  return [
    "# Kết quả thử tra từ bằng AI",
    "",
    "| Model · mức suy nghĩ | Đúng cụm | Đúng nghĩa | Đúng IPA | Lỗi | Quá 10 giây | Trung vị (ms) | Lâu nhất (ms) |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...summary,
    "",
    ...details,
  ].join("\n");
}

async function main() {
  const { values } = parseArgs({
    options: {
      models: { type: "string", default: GEMINI_MODELS.join(",") },
      levels: { type: "string", default: "minimal,low" },
      set: { type: "string", default: "all" },
      out: { type: "string" },
      json: { type: "string" },
    },
  });
  const levels = values.levels.split(",") as ThinkingLevel[];
  const cases = LOOKUP_CASES.filter(
    ({ isHeldOut = false }) =>
      values.set === "all" || isHeldOut === (values.set === "held-out"),
  );

  const app = await NestFactory.createApplicationContext(EvalModule, {
    logger: ["error"],
  });
  const ai = app.get(AiService);
  const google = createGoogle(app.get(ConfigService));

  const perModel = await Promise.all(
    values.models.split(",").map(async (model) => {
      const pending: Promise<Result>[] = [];
      for (const level of levels) {
        for (const item of cases) {
          pending.push(evaluate(ai, google, model, level, item));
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
