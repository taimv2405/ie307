CREATE TYPE "jlpt_level" AS ENUM('N5', 'N4', 'N3', 'N2', 'N1');--> statement-breakpoint
CREATE TYPE "jlpt_section" AS ENUM('vocab', 'grammar', 'reading', 'listening');--> statement-breakpoint
CREATE TABLE "exam_attempts" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "exam_attempts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint NOT NULL,
	"paper_id" text,
	"level" "jlpt_level" NOT NULL,
	"mode" text NOT NULL,
	"correct" integer NOT NULL,
	"total" integer NOT NULL,
	"percentage" integer NOT NULL,
	"passed" boolean NOT NULL,
	"duration_sec" integer NOT NULL,
	"wrong_question_ids" jsonb NOT NULL,
	"correct_question_ids" jsonb NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exam_papers" (
	"id" text PRIMARY KEY,
	"level" "jlpt_level" NOT NULL,
	"year" integer NOT NULL,
	"month" integer,
	"title" text NOT NULL,
	"source" text NOT NULL,
	"time_limit_sec" integer NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exam_questions" (
	"id" text PRIMARY KEY,
	"paper_id" text NOT NULL,
	"level" "jlpt_level" NOT NULL,
	"section" "jlpt_section" NOT NULL,
	"question_number" integer NOT NULL,
	"question_type" text,
	"prompt" text NOT NULL,
	"passage" text,
	"audio_text" text,
	"furigana" text,
	"options" jsonb NOT NULL,
	"correct_index" integer NOT NULL,
	"explanation_vi" text NOT NULL,
	"explanation_en" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE INDEX "exam_attempt_user_level_idx" ON "exam_attempts" ("user_id","level");--> statement-breakpoint
CREATE INDEX "exam_paper_level_year_idx" ON "exam_papers" ("level","year","month");--> statement-breakpoint
CREATE INDEX "exam_question_paper_idx" ON "exam_questions" ("paper_id","question_number");--> statement-breakpoint
CREATE INDEX "exam_question_level_section_idx" ON "exam_questions" ("level","section");--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_paper_id_exam_papers_id_fkey" FOREIGN KEY ("paper_id") REFERENCES "exam_papers"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "exam_questions" ADD CONSTRAINT "exam_questions_paper_id_exam_papers_id_fkey" FOREIGN KEY ("paper_id") REFERENCES "exam_papers"("id") ON DELETE CASCADE;