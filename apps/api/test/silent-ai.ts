import type { AiPartnerService } from "../src/social/ai-partner.service.js";

/** Tests do without a model, so partners give their written answers. */
export const SILENT_AI = {
  reply: () => Promise.resolve(null),
} as unknown as AiPartnerService;
