import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { jlptLevelSchema, jlptSectionSchema } from "@ie307/contracts";
import { z } from "zod";

const rawQuestionSchema = z.object({
  id: z.string().min(1),
  paperId: z.string().min(1),
  level: jlptLevelSchema,
  section: jlptSectionSchema,
  questionNumber: z.number().int().positive(),
  questionType: z.string().nullable().optional(),
  prompt: z.string().min(1),
  passage: z.string().nullable().optional(),
  audioText: z.string().nullable().optional(),
  furigana: z.string().nullable().optional(),
  options: z.array(z.string().min(1)).min(3).max(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationVi: z.string().min(1),
  explanationEn: z.string().min(1),
});

const rawPaperSchema = z.object({
  id: z.string().min(1),
  level: jlptLevelSchema,
  year: z.number().int().min(1990).max(2100),
  month: z.number().int().min(1).max(12).nullable(),
  title: z.string().min(1),
  source: z.string().min(1),
  timeLimitSec: z.number().int().positive(),
  sortOrder: z.number().int(),
  questions: z.array(rawQuestionSchema),
});

const levelBundleSchema = z.object({
  level: jlptLevelSchema,
  papers: z.array(rawPaperSchema),
});

export type SeedExamPaper = z.infer<typeof rawPaperSchema>;

function resolveDataDir(): string | null {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    here,
    path.resolve(process.cwd(), "src/exam/data"),
    path.resolve(process.cwd(), "apps/api/src/exam/data"),
  ];
  for (const dir of candidates) {
    if (
      fs.existsSync(dir) &&
      fs.readdirSync(dir).some((file) => file.endsWith(".json"))
    ) {
      return dir;
    }
  }
  return null;
}

/** Loads all imported JLPT level JSON bundles (n5.json, n4.json, ...) for DB seeding. */
export function loadExamSeedPapers(): SeedExamPaper[] {
  const dir = resolveDataDir();
  if (!dir) {
    return [];
  }

  const files = fs
    .readdirSync(dir)
    .filter((file) => /^n[1-5]\.json$/i.test(file))
    .sort();

  const papers: SeedExamPaper[] = [];
  for (const file of files) {
    const raw = JSON.parse(
      fs.readFileSync(path.join(dir, file), "utf8"),
    ) as unknown;
    const bundle = levelBundleSchema.parse(raw);
    papers.push(...bundle.papers);
  }
  return papers;
}
