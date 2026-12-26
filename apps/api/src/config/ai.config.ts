import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { AiModelDefinition, AiModuleOptions } from "@nestjs/ai";
import type { ConfigService } from "@nestjs/config";

/**
 * Both have a free tier and are regularly too busy to answer. The larger free
 * models are busy most of the time.
 */
export const GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
] as const;

export type ThinkingLevel = "minimal" | "low" | "medium" | "high";

export function createGoogle(config: ConfigService) {
  // Without a key only the calls fail, so the rest of the API still runs.
  return createGoogleGenerativeAI({
    apiKey: config.get<string>("GEMINI_API_KEY") || undefined,
  });
}

export function thinking(thinkingLevel: ThinkingLevel) {
  return { google: { thinkingConfig: { thinkingLevel } } };
}

export function createAiOptions(config: ConfigService): AiModuleOptions {
  const google = createGoogle(config);
  const [flash35, flash31] = GEMINI_MODELS;
  const lookup: Omit<AiModelDefinition, "model"> = {
    timeout: "5s",
    retry: false,
    providerOptions: thinking("minimal"),
  };
  // Someone is waiting for an answer, but mistakes are worse than a moment.
  const chat: Omit<AiModelDefinition, "model"> = {
    timeout: "8s",
    retry: false,
    providerOptions: thinking("low"),
  };
  return {
    models: {
      default: { model: google(flash35), fallback: "backup" },
      backup: google(flash31),
      lookup: { ...lookup, model: google(flash31) },
      lookupBackup: { ...lookup, model: google(flash35) },
      chat: { ...chat, model: google(flash35) },
      chatBackup: { ...chat, model: google(flash31) },
    },
    defaults: {
      timeout: "15s",
      retry: { attempts: 3, backoff: { delay: "500ms" } },
      // Without thinking the Japanese is full of mistakes. It takes about 7s.
      providerOptions: thinking("medium"),
    },
  };
}
