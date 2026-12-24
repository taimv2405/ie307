import {
  type CreateExamAttemptRequest,
  createExamAttemptRequestSchema,
  type ExamAttemptRecord,
  type ExamAttemptsResponse,
  type ExamPaperQuestionsResponse,
  type ExamPapersResponse,
  type ExamQuestionsResponse,
  type JlptLevel,
  jlptLevelSchema,
  type JlptSection,
  jlptSectionSchema,
} from "@ie307/contracts";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  StandardSchemaValidationPipe,
  UseGuards,
  UsePipes,
} from "@nestjs/common";
import { z } from "zod";
import { CurrentUser } from "../common/decorators/current-user.decorator.js";
import { AuthGuard } from "../common/guards/auth.guard.js";
import type { AccessTokenPayload } from "../common/types/auth.types.js";
import { ExamService } from "./exam.service.js";

const optionalSectionSchema = jlptSectionSchema.optional();
const optionalLevelSchema = jlptLevelSchema.optional();
const optionalIdsSchema = z.string().optional();
const optionalLimitSchema = z.coerce.number().int().min(1).max(200).optional();

@Controller("exam")
@UseGuards(AuthGuard)
@UsePipes(new StandardSchemaValidationPipe())
export class ExamController {
  constructor(private readonly examService: ExamService) {}

  @Get("papers")
  papers(
    @Query("level", { schema: jlptLevelSchema }) level: JlptLevel,
  ): Promise<ExamPapersResponse> {
    return this.examService.getPapersByLevel(level);
  }

  @Get("papers/:paperId/questions")
  paperQuestions(
    @Param("paperId") paperId: string,
  ): Promise<ExamPaperQuestionsResponse> {
    return this.examService.getPaperQuestions(paperId);
  }

  @Get("questions")
  async questions(
    @Query("level", { schema: jlptLevelSchema }) level: JlptLevel,
    @Query("section", { schema: optionalSectionSchema }) section?: JlptSection,
    @Query("ids", { schema: optionalIdsSchema }) idsParam?: string,
    @Query("limit", { schema: optionalLimitSchema }) limit?: number,
  ): Promise<ExamQuestionsResponse> {
    const ids = idsParam
      ? idsParam
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;
    const list = await this.examService.getQuestions({
      level,
      section,
      ids,
      limit,
    });
    return { questions: list };
  }

  @Get("attempts")
  attempts(
    @CurrentUser() user: AccessTokenPayload,
    @Query("level", { schema: optionalLevelSchema }) level?: JlptLevel,
  ): Promise<ExamAttemptsResponse> {
    return this.examService.getUserAttempts(user.sub, level);
  }

  @Post("attempts")
  @HttpCode(HttpStatus.CREATED)
  recordAttempt(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: createExamAttemptRequestSchema })
    body: CreateExamAttemptRequest,
  ): Promise<ExamAttemptRecord> {
    return this.examService.recordAttempt(user.sub, body);
  }
}
