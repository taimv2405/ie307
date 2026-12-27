// This entry skips checking each style, which takes longer than drawing it. The
// styles come with the app, and the server has checked the drawings.
import { Avatar, Style } from "@dicebear/core/lite";
import type { Drawing, DrawingStyle } from "@ie307/contracts";
import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";

import { logger } from "@/lib/logger";

import { STYLE_FILES } from "./style-files";

export const definitionSchema = z.object({
  components: z
    .record(
      z.string(),
      z.object({
        // Missing when a part repeats the variants of another one.
        variants: z.record(z.string(), z.unknown()).optional(),
        probability: z.number().optional(),
      }),
    )
    .default({}),
  colors: z
    .record(z.string(), z.object({ values: z.array(z.string()).default([]) }))
    .default({}),
});

export type LoadedStyle = {
  style: Style;
  definition: z.output<typeof definitionSchema>;
};

const styles = new Map<DrawingStyle, LoadedStyle | "failed">();
const loading = new Map<DrawingStyle, Promise<void>>();
const listeners = new Set<() => void>();

export function loadStyle(name: DrawingStyle): Promise<void> {
  const current = styles.get(name);
  if (current && current !== "failed") return Promise.resolve();

  let task = loading.get(name);
  if (!task) {
    task = STYLE_FILES[name]()
      .then(({ default: file }) => {
        styles.set(name, {
          style: new Style(file as ConstructorParameters<typeof Style>[0]),
          definition: definitionSchema.parse(file),
        });
      })
      .catch((error: unknown) => {
        logger.error("Could not load an avatar style", error);
        styles.set(name, "failed");
      })
      .finally(() => {
        loading.delete(name);
        listeners.forEach((listener) => listener());
      });
    loading.set(name, task);
  }
  return task;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Null while the style is still being read. */
export function useLoadedStyle(name: DrawingStyle | null) {
  const style = useSyncExternalStore(
    subscribe,
    () => (name && styles.get(name)) ?? null,
    () => null,
  );
  useEffect(() => {
    if (name) void loadStyle(name);
  }, [name]);
  return style;
}

function toOptions(
  { definition }: LoadedStyle,
  { seed, parts, colors }: Drawing,
) {
  const options: Record<string, string | number | string[]> = { seed };
  for (const [part, variant] of Object.entries(parts)) {
    // Picked in a version of the app that had other parts. DiceBear would leave
    // the part out, so let the seed choose instead.
    const variants = definition.components[part]?.variants;
    if (variant !== null && !Object.hasOwn(variants ?? {}, variant)) continue;
    options[`${part}Probability`] = variant === null ? 0 : 100;
    if (variant !== null) options[`${part}Variant`] = [variant];
  }
  for (const [name, color] of Object.entries(colors)) {
    options[`${name}Color`] = [color];
  }
  return options;
}

const MAX_CACHED = 300;
const cache = new Map<string, string>();

/** The drawing as SVG text. */
export function drawSvg(loaded: LoadedStyle, drawing: Drawing): string {
  const key = JSON.stringify(drawing);
  const cached = cache.get(key);
  if (cached) return cached;

  const svg = new Avatar(loaded.style, toOptions(loaded, drawing)).toString();
  if (cache.size >= MAX_CACHED) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, svg);
  return svg;
}
