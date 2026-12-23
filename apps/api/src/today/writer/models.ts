import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { AiModuleOptions } from "@nestjs/ai";
import type { ConfigService } from "@nestjs/config";

/**
 * Both have a free tier and are regularly too busy to answer. The larger free
 * models are busy most of the time.
 */
export function createAiOptions(config: ConfigService): AiModuleOptions {
  // Without a key only the calls fail, so the rest of the API still runs.
  const google = createGoogleGenerativeAI({
    apiKey: config.get<string>("GEMINI_API_KEY") || undefined,
  });
  return {
    models: {
      default: { model: google("gemini-3.5-flash-lite"), fallback: "backup" },
      backup: google("gemini-3.1-flash-lite"),
    },
    defaults: {
      timeout: "15s",
      retry: { attempts: 3, backoff: { delay: "500ms" } },
      // Without thinking the Japanese is full of mistakes. It takes about 7s.
      providerOptions: {
        google: { thinkingConfig: { thinkingLevel: "medium" } },
      },
    },
  };
}
