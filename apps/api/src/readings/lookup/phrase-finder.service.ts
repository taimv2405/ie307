import { splitWords } from "@ie307/contracts";
import { AiModelError, AiOutputError, AiService } from "@nestjs/ai";
import {
  GatewayTimeoutException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ResilienceTimeoutError } from "@nestjs/resilience";
import { getLookupPrompt, LOOKUP_INSTRUCTIONS } from "./instructions.js";
import {
  type FoundPhrase,
  phraseDraftSchema,
  readPhraseDraft,
} from "./phrase-draft.js";

const MAX_WAIT_MS = 9000;
const MODELS = ["lookup", "lookupBackup"];

@Injectable()
export class PhraseFinderService {
  private readonly logger = new Logger(PhraseFinderService.name);

  constructor(private readonly ai: AiService) {}

  async find(sentence: string, wordIndex: number): Promise<FoundPhrase> {
    const words = splitWords(sentence);
    const abortSignal = AbortSignal.timeout(MAX_WAIT_MS);
    let isTimeout = false;

    for (const model of MODELS) {
      try {
        const { object } = await this.ai.generateObject({
          label: "lookup",
          model,
          schema: phraseDraftSchema,
          instructions: LOOKUP_INSTRUCTIONS,
          prompt: getLookupPrompt(sentence, words, wordIndex),
          abortSignal,
        });
        const phrase = readPhraseDraft(object, words.length, wordIndex);
        if (phrase) {
          return phrase;
        }
        isTimeout = false;
        this.logger.warn(`The "${model}" model gave no usable phrase`);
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
