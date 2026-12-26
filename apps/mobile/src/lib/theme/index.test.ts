import { processColor } from "react-native";

import { APP_THEMES, THEMES, toCssVariables } from "@/lib/theme";

const fs = jest.requireActual<{
  readFileSync(path: string, encoding: "utf8"): string;
}>("fs");
const path = jest.requireActual<{
  resolve(...segments: string[]): string;
}>("path");

const css = fs.readFileSync(
  path.resolve(expect.getState().testPath ?? "", "../../../global.css"),
  "utf8",
);

const schemes: Record<string, string> = {
  ":root": "light",
  ".dark:root": "dark",
};

function toKey(name: string) {
  return name.replace(/-(\w)/g, (_, char: string) => char.toUpperCase());
}

function parseTokens(block: string) {
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [
      toKey(name),
      name === "radius" ? value.trim() : `hsl(${value.trim()})`,
    ]),
  );
}

const blocks = Object.fromEntries(
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, block]) => [
    schemes[selector.trim()],
    parseTokens(block),
  ]),
);

const themes = {
  light: blocks.light,
  dark: { ...blocks.light, ...blocks.dark },
};

test("the first theme matches the tokens in global.css", () => {
  expect(THEMES.ocean).toEqual(themes);
});

test("names the variables like global.css", () => {
  const names = [...css.matchAll(/(--[\w-]+):/g)].map(([, name]) => name);
  expect(Object.keys(toCssVariables(THEMES.violet.dark)).sort()).toEqual(
    [...new Set(names)].filter((name) => name !== "--radius").sort(),
  );
});

function getLuminance(color: string) {
  const argb = Number(processColor(color)) >>> 0;
  const [red, green, blue] = [16, 8, 0].map((shift) => {
    const channel = ((argb >> shift) & 255) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function getContrast(one: string, other: string) {
  const [dark, light] = [getLuminance(one), getLuminance(other)].sort(
    (a, b) => a - b,
  );
  return (light + 0.05) / (dark + 0.05);
}

const TEXT_ON = [
  ["foreground", "background"],
  ["cardForeground", "card"],
  ["mutedForeground", "background"],
  ["mutedForeground", "card"],
  ["mutedForeground", "muted"],
  ["primary", "background"],
  ["primary", "card"],
  ["primaryForeground", "primary"],
  ["primaryContainerForeground", "primaryContainer"],
] as const;

test.each(
  APP_THEMES.flatMap((theme) => [
    [theme, "light"] as const,
    [theme, "dark"] as const,
  ]),
)("text is easy to read in %s, %s", (theme, scheme) => {
  const colors = THEMES[theme][scheme];
  const hard = TEXT_ON.map(([text, surface]) => ({
    pair: `${text} on ${surface}`,
    contrast: getContrast(colors[text], colors[surface]),
  })).filter(({ contrast }) => !(contrast >= 4.5));
  expect(hard).toEqual([]);
});
