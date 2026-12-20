import type { SpeakingAssessment } from "@ie307/contracts";
import { openDatabaseSync } from "expo-sqlite";

export type HistoryStage = "baseline" | "word" | "chunk" | "sentence";
export type HistoryRow = {
  id: number;
  stage: HistoryStage;
  reference: string;
  provider: string;
  reliable: number;
  overall: number | null;
  createdAt: string;
};

let database: ReturnType<typeof openDatabaseSync> | undefined;
function db() {
  if (!database) {
    const connection = openDatabaseSync("speaking-guest-v1.db");
    connection.execSync(`
      CREATE TABLE IF NOT EXISTS attempts (
        id INTEGER PRIMARY KEY,
        phraseId TEXT NOT NULL,
        stage TEXT NOT NULL,
        reference TEXT NOT NULL,
        provider TEXT NOT NULL,
        reliable INTEGER NOT NULL,
        overall REAL,
        createdAt TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS attempts_phrase ON attempts(phraseId, id);
    `);
    database = connection;
  }
  return database;
}

export function recordAttempt(
  phraseId: string,
  stage: HistoryStage,
  reference: string,
  result: SpeakingAssessment,
) {
  db().runSync(
    "INSERT INTO attempts(phraseId, stage, reference, provider, reliable, overall, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
    phraseId,
    stage,
    reference,
    result.provider,
    result.reliable ? 1 : 0,
    result.reliable ? (result.scores?.overall ?? null) : null,
    new Date().toISOString(),
  );
}

export function readHistory(phraseId: string) {
  return db().getAllSync<HistoryRow>(
    "SELECT id, stage, reference, provider, reliable, overall, createdAt FROM attempts WHERE phraseId = ? ORDER BY id DESC LIMIT 30",
    phraseId,
  );
}

export function clearHistory(phraseId: string) {
  db().runSync("DELETE FROM attempts WHERE phraseId = ?", phraseId);
}

export function summarizeHistory(rows: HistoryRow[], reference: string) {
  const scores = rows
    .filter(
      (row) =>
        row.reliable === 1 &&
        row.provider === "openpronounce" &&
        (row.stage === "baseline" || row.stage === "sentence") &&
        row.reference === reference,
    )
    .flatMap((row) => (row.overall === null ? [] : [row.overall]));
  return {
    count: scores.length,
    latest: scores[0] ?? null,
    best: scores.length ? Math.max(...scores) : null,
  };
}
