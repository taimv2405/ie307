/**
 * Fetches and normalizes real JLPT exam papers for a given level (N5..N1)
 * from public structured JSON sources:
 *   1. yentownj/jlpt-study-guide (Official JLPT past papers by year/session)
 *   2. hoangkien1703/Open-JLPT (4-skill structured JLPT bank with passages & listening scripts)
 *
 * Usage:
 *   node apps/api/scripts/import-jlpt-level.mjs N5
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.resolve(__dirname, "../src/exam/data");

const YENTOWNJ_URL =
  "https://raw.githubusercontent.com/yentownj/jlpt-study-guide/main/data/open-exams.json";
const OPEN_JLPT_BASE =
  "https://raw.githubusercontent.com/hoangkien1703/Open-JLPT/main/app/src/main/assets/questions";

const OPTION_LETTERS = ["A", "B", "C", "D"];

const LEVEL_ARG = (process.argv[2] || "").toUpperCase();
if (!["N5", "N4", "N3", "N2", "N1"].includes(LEVEL_ARG)) {
  console.error(
    "Usage: node apps/api/scripts/import-jlpt-level.mjs <N5|N4|N3|N2|N1>",
  );
  process.exit(1);
}

function cleanText(text) {
  return String(text ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/<u>([\s\S]*?)<\/u>/g, "【$1】")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function applyUnderline(prompt, ul) {
  const p = cleanText(prompt);
  const u = cleanText(ul);
  if (!u || p.includes("【")) return p;
  if (u === p || u.length >= p.length - 1) return p;
  const idx = p.indexOf(u);
  if (idx >= 0) {
    return `${p.slice(0, idx)}【${u}】${p.slice(idx + u.length)}`;
  }
  return p;
}

function splitReadingPassageAndPrompt(rawPrompt) {
  const cleaned = cleanText(rawPrompt);
  const lines = cleaned
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length >= 2) {
    const last = lines[lines.length - 1];
    if (
      /[？?]$|か。?$|どれですか。?$|どれか。?$|何ですか。?$|どうしますか。?$/.test(
        last,
      )
    ) {
      return {
        passage: lines.slice(0, -1).join("\n"),
        prompt: last,
      };
    }
  }
  return { passage: null, prompt: cleaned };
}

function isCleanQuestion(options, answerIndex) {
  if (!Array.isArray(options) || options.length < 3 || options.length > 4) {
    return false;
  }
  if (
    typeof answerIndex !== "number" ||
    !Number.isInteger(answerIndex) ||
    answerIndex < 0 ||
    answerIndex >= options.length
  ) {
    return false;
  }
  return options.every(
    (opt) =>
      typeof opt === "string" &&
      opt.trim().length > 0 &&
      !/^[1-4a-dA-D①-④]$/.test(opt.trim()),
  );
}

/**
 * Classifies a yentownj question into vocab / grammar / reading.
 * Listening questions (without audio scripts) are skipped so every question
 * in the DB is 100% playable without missing audio/images.
 */
function classifyYentownjSection(level, examKey, q) {
  if (level === "N5" || level === "N4") {
    // N5/N4 structure: s=0 Vocab/Kanji, s=1 Grammar (first ~26) + Reading (rest), s=2 Listening
    if (q.s === 0) return "vocab";
    if (q.s === 1) {
      const text = cleanText(q.prompt);
      const isGrammarFill =
        text.includes("（　）") ||
        text.includes("★") ||
        /【\d+】/.test(text) ||
        /\s\d{2}\s/.test(text);
      if (isGrammarFill) return "grammar";
      return text.length >= 70 && text.includes("\n") ? "reading" : "grammar";
    }
    return null; // s=2 listening lacks audio scripts in open-exams.json
  }

  // N3 / N2 / N1 structure: s=0 Vocab, s=1 Grammar, s=2 Reading, s=3 Listening
  if (q.s === 0) return "vocab";
  if (q.s === 1) return "grammar";
  if (q.s === 2) return "reading";
  return null;
}

function inferYentownjType(section, prompt, ul) {
  if (section === "vocab") {
    if (prompt.includes("（　）") || prompt.includes("（　　）"))
      return "CONTEXT";
    if (ul && ul.length >= prompt.length - 4) return "PARAPHRASE";
    if (ul && /[\u4E00-\u9FFF]/.test(ul)) return "KANJI_READING";
    return "ORTHOGRAPHY";
  }
  if (section === "grammar") {
    if (prompt.includes("★")) return "STAR_ORDER";
    if (/【\d+】/.test(prompt) || prompt.length > 90) return "TEXT_GRAMMAR";
    return "GRAMMAR_FORM";
  }
  if (section === "reading") return "READING_PASSAGE";
  return null;
}

function parseYearMonth(examKey) {
  // e.g. "N5-2010-00" -> { year: 2010, month: null }, "N5-2012-12" -> { year: 2012, month: 12 }
  const match = examKey.match(/^N[1-5]-(\d{4})-(\d{2})$/);
  if (!match) return { year: 2010, month: null };
  const year = Number(match[1]);
  const rawMonth = Number(match[2]);
  const month = rawMonth === 7 || rawMonth === 12 ? rawMonth : null;
  return { year, month };
}

function formatPaperPeriod(year, month) {
  return month ? `${String(month).padStart(2, "0")}/${year}` : `${year}`;
}

async function importYentownjPapers(level) {
  const res = await fetch(YENTOWNJ_URL, {
    headers: { "User-Agent": "ie307-jlpt-importer" },
  });
  if (!res.ok)
    throw new Error(`Failed to fetch yentownj open-exams.json: ${res.status}`);
  const allExams = await res.json();

  const matchingKeys = Object.keys(allExams)
    .filter((k) => k.startsWith(`${level}-`))
    .sort();

  const papers = [];
  for (const key of matchingKeys) {
    const exam = allExams[key];
    const { year, month } = parseYearMonth(key);
    const period = formatPaperPeriod(year, month);
    const paperId = month
      ? `${level.toLowerCase()}-${year}-${String(month).padStart(2, "0")}`
      : `${level.toLowerCase()}-${year}`;

    const questions = [];
    let qCounter = 0;

    for (const raw of exam.questions || []) {
      const section = classifyYentownjSection(level, key, raw);
      if (!section) continue;
      if (!isCleanQuestion(raw.options, raw.a)) continue;

      const options = raw.options.map((o) => cleanText(o));
      let prompt = applyUnderline(raw.prompt, raw.ul);
      let passage = null;

      if (section === "reading") {
        const split = splitReadingPassageAndPrompt(prompt);
        passage = split.passage;
        prompt = split.prompt;
      }

      if (!prompt) continue;

      qCounter += 1;
      const answerLetter = OPTION_LETTERS[raw.a] ?? String(raw.a + 1);
      const answerText = options[raw.a];
      const questionType = inferYentownjType(section, prompt, raw.ul);

      questions.push({
        id: `${paperId}:q${String(qCounter).padStart(3, "0")}`,
        paperId,
        level,
        section,
        questionNumber: qCounter,
        questionType,
        prompt,
        passage,
        audioText: null,
        furigana: null,
        options,
        correctIndex: raw.a,
        explanationVi: `Đáp án chính thức đề JLPT ${level} (${period}): ${answerLetter}. 「${answerText}」.`,
        explanationEn: `Official JLPT ${level} (${period}) answer: ${answerLetter}. 「${answerText}」.`,
      });
    }

    if (questions.length > 0) {
      papers.push({
        id: paperId,
        level,
        year,
        month,
        title: `JLPT ${level} · ${period}`,
        source: `Đề chính thức ${period}`,
        timeLimitSec: questions.length * 55,
        sortOrder: year * 100 + (month ?? 0),
        questions,
      });
    }
  }

  return papers;
}

async function importOpenJlptPaper(level) {
  const slug = level.toLowerCase();
  const sections = [
    ["vocabulary", "vocab"],
    ["grammar", "grammar"],
    ["reading", "reading"],
    ["listening", "listening"],
  ];

  const paperId = `${slug}-open-jlpt`;
  const questions = [];
  let qCounter = 0;

  for (const [fileSlug, section] of sections) {
    const url = `${OPEN_JLPT_BASE}/${slug}/${fileSlug}.json`;
    const res = await fetch(url, {
      headers: { "User-Agent": "ie307-jlpt-importer" },
    });
    if (!res.ok) {
      console.warn(`Skipping ${url}: HTTP ${res.status}`);
      continue;
    }
    const data = await res.json();
    const passageMap = new Map();
    for (const p of data.passages || []) {
      const header = p.title ? `${cleanText(p.title)}\n` : "";
      passageMap.set(p.id, `${header}${cleanText(p.text)}`);
    }

    for (const raw of data.questions || []) {
      if (!isCleanQuestion(raw.choices, raw.answer)) continue;
      const options = raw.choices.map((c) => cleanText(c));
      const prompt = cleanText(raw.prompt);
      if (!prompt) continue;

      let passage = raw.passageId
        ? (passageMap.get(raw.passageId) ?? null)
        : null;
      let audioText = null;

      if (section === "listening") {
        const situation = raw.situation ? cleanText(raw.situation) : "";
        const scriptLines = Array.isArray(raw.script) ? raw.script : [];
        if (scriptLines.length === 0) continue;

        const spokenParts = [];
        const transcriptParts = [];
        if (situation) {
          spokenParts.push(situation);
          transcriptParts.push(`（${situation}）`);
        }
        for (const turn of scriptLines) {
          const lineText = cleanText(turn.text);
          if (!lineText) continue;
          const speakerJp =
            turn.speaker === "F"
              ? "女"
              : turn.speaker === "M"
                ? "男"
                : turn.speaker || "";
          transcriptParts.push(
            speakerJp ? `${speakerJp}：${lineText}` : lineText,
          );
          spokenParts.push(lineText);
        }
        if (spokenParts.length === 0) continue;
        audioText = spokenParts.join("\n");
        passage = transcriptParts.join("\n");
      }

      qCounter += 1;
      const answerLetter = OPTION_LETTERS[raw.answer] ?? String(raw.answer + 1);
      const answerText = options[raw.answer];
      const rawExplanation = cleanText(raw.explanation);

      questions.push({
        id: `${paperId}:${raw.id}`,
        paperId,
        level,
        section,
        questionNumber: qCounter,
        questionType: raw.type ? String(raw.type) : null,
        prompt,
        passage,
        audioText,
        furigana: null,
        options,
        correctIndex: raw.answer,
        explanationVi: rawExplanation
          ? `Đáp án đúng: ${answerLetter}. 「${answerText}」.\n${rawExplanation}`
          : `Đáp án đúng: ${answerLetter}. 「${answerText}」.`,
        explanationEn:
          rawExplanation ||
          `Correct answer: ${answerLetter}. 「${answerText}」.`,
      });
    }
  }

  return {
    id: paperId,
    level,
    year: 2024,
    month: null,
    title: `JLPT ${level} · Bộ chuẩn 4 kỹ năng`,
    source: "Đủ 4 kỹ năng · Có phần nghe",
    timeLimitSec: 90 * 60,
    sortOrder: 202499,
    questions,
  };
}

async function main() {
  console.log(`Importing real JLPT papers for level ${LEVEL_ARG}...`);
  const [yentownjPapers, openJlptPaper] = await Promise.all([
    importYentownjPapers(LEVEL_ARG),
    importOpenJlptPaper(LEVEL_ARG),
  ]);

  const papers = [openJlptPaper, ...yentownjPapers].sort(
    (a, b) => b.sortOrder - a.sortOrder,
  );

  // Sanity check unique IDs
  const seen = new Set();
  for (const paper of papers) {
    for (const q of paper.questions) {
      if (seen.has(q.id)) throw new Error(`Duplicate question id: ${q.id}`);
      seen.add(q.id);
    }
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const outPath = path.join(OUTPUT_DIR, `${LEVEL_ARG.toLowerCase()}.json`);
  fs.writeFileSync(
    outPath,
    `${JSON.stringify({ level: LEVEL_ARG, papers }, null, 2)}\n`,
    "utf8",
  );

  let total = 0;
  for (const paper of papers) {
    const counts = { vocab: 0, grammar: 0, reading: 0, listening: 0 };
    for (const q of paper.questions) counts[q.section] += 1;
    total += paper.questions.length;
    console.log(
      `  ✓ ${paper.id} (${paper.title}): ${paper.questions.length} Qs`,
      counts,
    );
  }
  console.log(`Saved ${total} verified ${LEVEL_ARG} questions to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
