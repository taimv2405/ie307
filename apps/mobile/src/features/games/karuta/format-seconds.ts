import type { AppLanguage } from "@/lib/i18n";

export function formatSeconds(ms: number, language: AppLanguage): string {
  const seconds = (ms / 1_000).toFixed(2);
  return language === "vi" ? seconds.replace(".", ",") : seconds;
}
