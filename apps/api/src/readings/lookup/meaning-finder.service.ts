import type { DictionaryWord, TextSpan } from "@ie307/contracts";
import { AiModelError, AiOutputError, AiService } from "@nestjs/ai";
import {
  GatewayTimeoutException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ResilienceTimeoutError } from "@nestjs/resilience";
import {
  getLookupInstructions,
  getLookupPrompt,
  type MeaningLanguage,
} from "./instructions.js";
import {
  type FoundMeaning,
  meaningDraftSchema,
  readMeaningDraft,
} from "./meaning-draft.js";

const MAX_WAIT_MS = 9000;
const MODELS = ["lookup", "lookupBackup"];

@Injectable()
export class MeaningFinderService {
  private readonly logger = new Logger(MeaningFinderService.name);

  constructor(private readonly ai: AiService) {}

  async find(
    sentence: string,
    span: TextSpan,
    words: DictionaryWord[],
    meaningIn: MeaningLanguage,
  ): Promise<FoundMeaning> {
    const abortSignal = AbortSignal.timeout(MAX_WAIT_MS);
    let isTimeout = false;

    for (const model of MODELS) {
      try {
        const { object } = await this.ai.generateObject({
          label: "lookup",
          model,
          schema: meaningDraftSchema,
          instructions: getLookupInstructions(meaningIn),
          prompt: getLookupPrompt(sentence, span, words),
          abortSignal,
        });
        const found = readMeaningDraft(object, words);
        if (found) {
          return found;
        }
        isTimeout = false;
        this.logger.warn(`The "${model}" model gave no usable meaning`);
      } catch (error) {
        isTimeout =
          abortSignal.aborted ||
          (error instanceof AiModelError &&
            error.cause instanceof ResilienceTimeoutError);
        if (!(error instanceof AiOutputError)) {
          this.logger.error(
            `The "${model}" model failed. Is GEMINI_API_KEY set?`,
            error instanceof Error ? error.stack : error,
          );
        }
        if (abortSignal.aborted) {
          break;
        }
      }
    }
    throw isTimeout
      ? new GatewayTimeoutException("Looking up the word took too long")
      : new ServiceUnavailableException("Could not look up the word");
  }
}
