import type { CreateActivityRequest } from "@ie307/contracts";
import { AiOutputError, AiService } from "@nestjs/ai";
import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from "@nestjs/common";
import {
  type ActivityDraft,
  activityDraftSchema,
  readActivityDraft,
} from "./activity-draft.js";
import { getInstructions } from "./instructions.js";

/** The learner is watching a spinner, all attempts together get this long. */
const MAX_WAIT_MS = 30_000;
/** The second one is asked when the answer of the first one is not usable. */
const MODELS = ["default", "backup"];

@Injectable()
export class ActivityWriterService {
  private readonly logger = new Logger(ActivityWriterService.name);

  constructor(private readonly ai: AiService) {}

  /** Writes phrases for what the learner typed. Nothing else is sent out. */
  async write(request: CreateActivityRequest) {
    const abortSignal = AbortSignal.timeout(MAX_WAIT_MS);

    for (const model of MODELS) {
      const draft = await this.askModel(model, request, abortSignal);
      if (draft && !draft.isActivity) {
        throw new UnprocessableEntityException("The text is not an activity");
      }
      const activity = draft && readActivityDraft(draft, request.language);
      if (activity) {
        return activity;
      }
      this.logger.warn(`The "${model}" model gave no usable phrases`);
    }
    throw new ServiceUnavailableException("Could not write the phrases");
  }

  /** Returns null for an answer that cannot be read. */
  private async askModel(
    model: string,
    { language, level, text }: CreateActivityRequest,
    abortSignal: AbortSignal,
  ): Promise<ActivityDraft | null> {
    try {
      const { object } = await this.ai.generateObject({
        label: "write-activity",
        model,
        schema: activityDraftSchema,
        instructions: getInstructions(language, level),
        prompt: `The learner's activity: ${JSON.stringify(text)}`,
        abortSignal,
      });
      return object;
    } catch (error) {
      if (error instanceof AiOutputError) {
        return null;
      }
      this.logger.error(
        "Could not reach a model. Is GEMINI_API_KEY set?",
        error instanceof Error ? error.stack : error,
      );
      throw new ServiceUnavailableException("Could not write the phrases");
    }
  }
}
