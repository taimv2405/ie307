/**
 * Writes src/lib/kanji/stroke-data.ts: the strokes of every kanji in the study
 * decks, in the order they are written.
 *
 * node scripts/build-kanji-strokes.mjs <folder with the svg files of KanjiVG>
 *
 * The input is https://github.com/KanjiVG/kanjivg, folder "kanji", CC BY-SA 3.0.
 * Run it again after adding a kanji to a deck; a test tells when one is missing.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [, , input] = process.argv;
if (!input) {
  throw new Error("Give the folder with the svg files of KanjiVG");
}

const root = join(import.meta.dirname, "..");
const decks = join(root, "src/features/study/data");
const kanji = new Set(
  readdirSync(decks)
    .filter((name) => /^study-n\d\.ts$/.test(name))
    .sort()
    .reverse()
    .flatMap((name) => [
      ...readFileSync(join(decks, name), "utf8").matchAll(
        /character: "([^"]+)"/g,
      ),
    ])
    .map(([, character]) => character),
);

const round = (value) => Math.round(value * 10);
const write = (tenths) => String(tenths / 10);

/** Every curve becomes six numbers from where the last one ended. */
function toCurves(path) {
  const tokens = path.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g);
  const curves = [];
  let at = { x: 0, y: 0 };
  let start = null;
  /** The second handle of the last curve, for the short form. */
  let handle = null;
  let command = "";
  let index = 0;
  const isNumber = () =>
    index < tokens.length && !/[a-zA-Z]/.test(tokens[index]);
  const next = () => Number(tokens[index++]);

  while (index < tokens.length) {
    if (!isNumber()) command = tokens[index++];
    const isRelative = command === command.toLowerCase();
    const read = () => ({
      x: next() + (isRelative ? at.x : 0),
      y: next() + (isRelative ? at.y : 0),
    });
    if (command === "M") {
      at = start = read();
      continue;
    }
    let first;
    if (command.toLowerCase() === "c") {
      first = read();
    } else if (command.toLowerCase() === "s") {
      first = handle
        ? { x: 2 * at.x - handle.x, y: 2 * at.y - handle.y }
        : { ...at };
    } else {
      throw new Error(`Cannot read "${command}" in ${path}`);
    }
    const second = read();
    const end = read();
    curves.push([at, first, second, end]);
    handle = second;
    at = end;
  }
  return { start, curves };
}

function toPath(path) {
  const { start, curves } = toCurves(path);
  const numbers = curves.flatMap(([from, ...points]) =>
    points.flatMap(({ x, y }) => [
      write(round(x) - round(from.x)),
      write(round(y) - round(from.y)),
    ]),
  );
  return `M${write(round(start.x))} ${write(round(start.y))}c${numbers.join(" ")}`;
}

const rows = [...kanji].map((character) => {
  const code = character.codePointAt(0).toString(16).padStart(5, "0");
  const svg = readFileSync(join(input, `${code}.svg`), "utf8");
  const paths = [
    ...svg.matchAll(/<path id="kvg:[0-9a-f]+-s(\d+)"[^>]*? d="([^"]+)"/g),
  ];
  if (
    paths.length === 0 ||
    paths.some(([, place], index) => Number(place) !== index + 1)
  ) {
    throw new Error(`The strokes of ${character} are not in order`);
  }
  const strokes = paths.map(([, , path]) => `    "${toPath(path)}",\n`);
  return `  ${character}: [\n${strokes.join("")}  ],\n`;
});

writeFileSync(
  join(root, "src/lib/kanji/stroke-data.ts"),
  `// Made by scripts/build-kanji-strokes.mjs, do not edit.
//
// From KanjiVG (https://kanjivg.tagaini.net), Copyright (C) 2009/2010/2011
// Ulrich Apel, CC BY-SA 3.0. Changed: only some kanji, with rounded curves.
// This file is under the same license.

/** On a square of 109, one line for each stroke, in the order of writing. */
export const STROKE_DATA: Readonly<Record<string, readonly string[]>> = {
${rows.join("")}};
`,
);
console.log(`${rows.length} kanji`);
