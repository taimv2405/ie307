CREATE TABLE "speaking_attempts" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "speaking_attempts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint NOT NULL,
	"phrase_id" text NOT NULL,
	"session_id" uuid NOT NULL,
	"stage" text NOT NULL,
	"reference_text" text NOT NULL,
	"provider" text NOT NULL,
	"model_version" text,
	"reliable" boolean NOT NULL,
	"overall_score" real,
	"accuracy_score" real,
	"fluency_score" real,
	"prosody_score" real,
	"assessment_details" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "speaking_attempt_stage" CHECK ("stage" in ('baseline', 'word', 'chunk', 'sentence')),
	CONSTRAINT "speaking_attempt_scores" CHECK ((
        "reliable" and
        "overall_score" is not null and "overall_score" between 0 and 100 and
        "accuracy_score" is not null and "accuracy_score" between 0 and 100 and
        "fluency_score" is not null and "fluency_score" between 0 and 100 and
        "prosody_score" is not null and "prosody_score" between 0 and 100
      ) or (
        not "reliable" and
        "overall_score" is null and "accuracy_score" is null and
        "fluency_score" is null and "prosody_score" is null
      ))
);
--> statement-breakpoint
CREATE TABLE "speaking_groups" (
	"id" text PRIMARY KEY,
	"name_en" text NOT NULL,
	"name_vi" text NOT NULL,
	"sort_order" integer NOT NULL UNIQUE
);
--> statement-breakpoint
CREATE TABLE "speaking_phrases" (
	"id" text PRIMARY KEY,
	"topic_id" text NOT NULL,
	"english" text NOT NULL,
	"vietnamese" text NOT NULL,
	"difficulty" text NOT NULL,
	"audio_url" text,
	"sort_order" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "speaking_phrases_topic_id_sort_order_unique" UNIQUE("topic_id","sort_order"),
	CONSTRAINT "speaking_phrase_difficulty" CHECK ("difficulty" in ('A1', 'A2', 'B1', 'B2')),
	CONSTRAINT "speaking_phrase_text" CHECK (length(trim("english")) between 1 and 500 and length(trim("vietnamese")) > 0)
);
--> statement-breakpoint
CREATE TABLE "speaking_topics" (
	"id" text PRIMARY KEY,
	"group_id" text NOT NULL,
	"name_en" text NOT NULL,
	"name_vi" text NOT NULL,
	"sort_order" integer NOT NULL,
	CONSTRAINT "speaking_topics_group_id_sort_order_unique" UNIQUE("group_id","sort_order")
);
--> statement-breakpoint
CREATE INDEX "speaking_attempt_user_created_idx" ON "speaking_attempts" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "speaking_attempt_phrase_idx" ON "speaking_attempts" ("phrase_id");--> statement-breakpoint
CREATE INDEX "speaking_attempt_session_idx" ON "speaking_attempts" ("user_id","session_id");--> statement-breakpoint
ALTER TABLE "speaking_attempts" ADD CONSTRAINT "speaking_attempts_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "speaking_attempts" ADD CONSTRAINT "speaking_attempts_phrase_id_speaking_phrases_id_fkey" FOREIGN KEY ("phrase_id") REFERENCES "speaking_phrases"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "speaking_phrases" ADD CONSTRAINT "speaking_phrases_topic_id_speaking_topics_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "speaking_topics"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "speaking_topics" ADD CONSTRAINT "speaking_topics_group_id_speaking_groups_id_fkey" FOREIGN KEY ("group_id") REFERENCES "speaking_groups"("id") ON DELETE RESTRICT;