export type WordEdit = {
  kind: "match" | "substitution" | "deletion" | "insertion";
  expected: string | null;
  heard: string | null;
};

export function tokenize(text: string): string[] {
  return (
    text
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .match(/[a-z0-9]+(?:'[a-z0-9]+)*/g) ?? []
  );
}

export function evaluateTranscription(reference: string, transcript: string) {
  const a = tokenize(reference);
  const b = tokenize(transcript);
  const dp = Array.from({ length: a.length + 1 }, () =>
    Array<number>(b.length + 1).fill(0),
  );
  for (let i = 0; i <= a.length; i++) dp[i]![0] = i;
  for (let j = 0; j <= b.length; j++) dp[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + Number(a[i - 1] !== b[j - 1]),
      );
    }
  }
  const edits: WordEdit[] = [];
  let i = a.length;
  let j = b.length;
  while (i || j) {
    if (
      i &&
      j &&
      dp[i]![j] === dp[i - 1]![j - 1]! + Number(a[i - 1] !== b[j - 1])
    ) {
      edits.push({
        kind: a[i - 1] === b[j - 1] ? "match" : "substitution",
        expected: a[--i]!,
        heard: b[--j]!,
      });
    } else if (i && dp[i]![j] === dp[i - 1]![j]! + 1) {
      edits.push({ kind: "deletion", expected: a[--i]!, heard: null });
    } else {
      edits.push({ kind: "insertion", expected: null, heard: b[--j]! });
    }
  }
  edits.reverse();
  const substitutions = edits.filter((e) => e.kind === "substitution").length;
  const deletions = edits.filter((e) => e.kind === "deletion").length;
  const insertions = edits.filter((e) => e.kind === "insertion").length;
  return {
    edits,
    substitutions,
    deletions,
    insertions,
    wordErrorRate: a.length
      ? (substitutions + deletions + insertions) / a.length
      : null,
  };
}
