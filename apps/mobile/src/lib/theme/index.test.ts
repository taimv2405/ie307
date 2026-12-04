import { NAV_THEME, THEME } from "@/lib/theme";

const fs = jest.requireActual<{
  readFileSync(path: string, encoding: "utf8"): string;
}>("fs");
const path = jest.requireActual<{
  resolve(...segments: string[]): string;
}>("path");

const testDir = path.resolve(expect.getState().testPath ?? "", "..");

const css = fs.readFileSync(path.resolve(testDir, "../../global.css"), "utf8");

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

type Scheme = keyof typeof THEME;
type ColorToken = Exclude<keyof (typeof THEME)["light"], "radius">;

const DESIGN_COLORS: Record<Scheme, Partial<Record<ColorToken, string>>> = {
  light: {
    background: "#FFFFFF",
    foreground: "#090B0C",
    card: "#FFFFFF",
    cardForeground: "#090B0C",
    popover: "#FFFFFF",
    popoverForeground: "#090B0C",
    primary: "#00786F",
    primaryForeground: "#F0FDFA",
    primaryContainer: "#CCFBF1",
    primaryContainerForeground: "#090B0C",
    secondary: "#F4F4F5",
    secondaryForeground: "#18181B",
    muted: "#F1F3F3",
    mutedForeground: "#5B6B6F",
    accent: "#F1F3F3",
    accentForeground: "#161B1D",
    destructive: "#E7000B",
    border: "#E3E7E8",
    input: "#E3E7E8",
    ring: "#9CA8AB",
    wordUnknown: "#FDE68A",
    wordLearning: "#CCFBF1",
    wordLearningMark: "#00786F",
  },
  dark: {
    background: "#090B0C",
    foreground: "#F9FBFB",
    card: "#161B1D",
    cardForeground: "#F9FBFB",
    popover: "#161B1D",
    popoverForeground: "#F9FBFB",
    primary: "#2DD4BF",
    primaryForeground: "#042F2E",
    primaryContainer: "#134E4A",
    primaryContainerForeground: "#F9FBFB",
    secondary: "#27272A",
    secondaryForeground: "#FAFAFA",
    muted: "#22292B",
    mutedForeground: "#9CA8AB",
    accent: "#22292B",
    accentForeground: "#F9FBFB",
    destructive: "#FF6467",
    border: "#222324",
    input: "#2E3030",
    ring: "#67787C",
    wordUnknown: "#5C4813",
    wordLearning: "#134E4A",
    wordLearningMark: "#2DD4BF",
  },
};

const CHART_COLORS = {
  chart1: "hsl(171.7 81.4% 60%)",
  chart2: "hsl(173.6 100% 36.7%)",
  chart3: "hsl(174.8 100% 29.4%)",
  chart4: "hsl(175.5 100% 23.5%)",
  chart5: "hsl(176.8 100% 18.6%)",
};

type Rgb = [number, number, number];

function hslToRgb(value: string): Rgb {
  const match = /^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(value);
  if (!match) {
    throw new Error(`Not an hsl() color: ${value}`);
  }
  const [h, s, l] = [
    Number(match[1]),
    Number(match[2]) / 100,
    Number(match[3]) / 100,
  ];
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [channel(0), channel(8), channel(4)].map((c) =>
    Math.round(c * 255),
  ) as Rgb;
}

function toHex(rgb: Rgb) {
  return `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

function blend(top: Rgb, bottom: Rgb, alpha: number): Rgb {
  return top.map((c, i) =>
    Math.round(c * alpha + bottom[i] * (1 - alpha)),
  ) as Rgb;
}

const WHITE: Rgb = [255, 255, 255];

describe("THEME", () => {
  test("matches the tokens in global.css", () => {
    expect(THEME).toEqual(themes);
  });

  test.each(["light", "dark"] as const)(
    "matches the DESIGN.md colors in %s mode",
    (scheme) => {
      const actual = Object.fromEntries(
        Object.keys(DESIGN_COLORS[scheme]).map((token) => [
          token,
          toHex(hslToRgb(THEME[scheme][token as ColorToken])),
        ]),
      );
      expect(actual).toEqual(DESIGN_COLORS[scheme]);
    },
  );

  test.each(["light", "dark"] as const)(
    "keeps the chart colors unchanged in %s mode",
    (scheme) => {
      expect(THEME[scheme]).toMatchObject(CHART_COLORS);
    },
  );

  test.each(["light", "dark"] as const)(
    "feeds the navigation theme in %s mode",
    (scheme) => {
      expect(NAV_THEME[scheme].colors).toEqual({
        background: THEME[scheme].background,
        border: THEME[scheme].border,
        card: THEME[scheme].card,
        notification: THEME[scheme].destructive,
        primary: THEME[scheme].primary,
        text: THEME[scheme].foreground,
      });
    },
  );
});

describe("contrast", () => {
  const TEXT_PAIRS: [ColorToken, ColorToken][] = [
    ["foreground", "background"],
    ["primary", "background"],
    ["primaryForeground", "primary"],
    ["mutedForeground", "background"],
    ["mutedForeground", "card"],
    ["mutedForeground", "muted"],
    ["destructive", "card"],
    ["foreground", "primaryContainer"],
    ["primaryContainerForeground", "primaryContainer"],
    ["foreground", "wordUnknown"],
    ["foreground", "wordLearning"],
  ];

  describe.each(["light", "dark"] as const)("in %s mode", (scheme) => {
    const rgb = (token: ColorToken) => hslToRgb(THEME[scheme][token]);

    test.each(TEXT_PAIRS)("%s on %s is at least 4.5:1", (text, background) => {
      expect(contrast(rgb(text), rgb(background))).toBeGreaterThanOrEqual(4.5);
    });
  });

  test("white on the destructive button is at least 4.5:1 in light mode", () => {
    const destructive = hslToRgb(THEME.light.destructive);
    expect(contrast(WHITE, destructive)).toBeGreaterThanOrEqual(4.5);
  });

  test("white on the destructive button (60% over background) is at least 4.5:1 in dark mode", () => {
    const button = blend(
      hslToRgb(THEME.dark.destructive),
      hslToRgb(THEME.dark.background),
      0.6,
    );
    expect(contrast(WHITE, button)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("tailwind config", () => {
  const config = jest.requireActual<{
    theme: { colors: Record<string, Record<string, string>> };
  }>(path.resolve(testDir, "../../../tailwind.config.js"));

  test("exposes the new color tokens", () => {
    expect(config.theme.colors.primary).toMatchObject({
      container: "hsl(var(--primary-container))",
      "container-foreground": "hsl(var(--primary-container-foreground))",
    });
    expect(config.theme.colors.word).toEqual({
      unknown: "hsl(var(--word-unknown))",
      learning: "hsl(var(--word-learning))",
      "learning-mark": "hsl(var(--word-learning-mark))",
    });
  });
});

describe("splash screen", () => {
  const appConfig = jest.requireActual<{
    expo: { plugins: (string | [string, Record<string, unknown>])[] };
  }>(path.resolve(testDir, "../../../app.json"));

  test("matches the app background in light and dark mode", () => {
    const splash = appConfig.expo.plugins.find(
      (plugin) => Array.isArray(plugin) && plugin[0] === "expo-splash-screen",
    );
    expect(splash?.[1]).toMatchObject({
      backgroundColor: toHex(hslToRgb(THEME.light.background)),
      image: "./assets/images/splash-icon-light.png",
      dark: {
        backgroundColor: toHex(hslToRgb(THEME.dark.background)),
        image: "./assets/images/splash-icon.png",
      },
    });
  });
});
