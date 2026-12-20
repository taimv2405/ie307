import { Controller, Get, Param } from "@nestjs/common";
import { SpeakingCatalogService } from "./speaking-catalog.service.js";

@Controller("speaking")
export class SpeakingCatalogController {
  constructor(private readonly catalog: SpeakingCatalogService) {}

  @Get("groups")
  groups() {
    return this.catalog.groups();
  }

  @Get("groups/:groupId/topics")
  topics(@Param("groupId") groupId: string) {
    return this.catalog.topics(groupId);
  }

  @Get("topics/:topicId/phrases")
  phrases(@Param("topicId") topicId: string) {
    return this.catalog.phrases(topicId);
  }
}
