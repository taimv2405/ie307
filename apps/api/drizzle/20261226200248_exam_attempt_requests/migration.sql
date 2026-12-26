ALTER TABLE "exam_attempts" ADD COLUMN "request_id" text;--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempt_user_request_unique" UNIQUE("user_id","request_id");