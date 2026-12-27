import type { AppLanguage } from "./index";

const formats = new Map<string, Intl.DateTimeFormat>();

/**
 * Like `toLocaleString`, but keeps the format: making one takes far longer than
 * using it, and lists need it in every row.
 */
export function formatDate(
  date: Date,
  language: AppLanguage,
  options: Intl.DateTimeFormatOptions,
): string {
  const key = language + JSON.stringify(options);
  let format = formats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(language, options);
    formats.set(key, format);
  }
  return format.format(date);
}

export function formatTime(date: Date, language: AppLanguage): string {
  return formatDate(date, language, { hour: "2-digit", minute: "2-digit" });
}
