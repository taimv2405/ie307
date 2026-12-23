CREATE TYPE "learning_language" AS ENUM('en', 'ja');--> statement-breakpoint
CREATE TYPE "review_rating" AS ENUM('forgot', 'hard', 'good');--> statement-breakpoint
CREATE TABLE "activity_phrases" (
	"id" text PRIMARY KEY,
	"language" "learning_language" NOT NULL,
	"activity_id" text NOT NULL,
	"text" text NOT NULL,
	"pronunciation" text,
	"meaning" text NOT NULL,
	"usage" text NOT NULL,
	"grammar_pattern" text NOT NULL,
	"example_text" text NOT NULL,
	"example_translation" text NOT NULL,
	"example_spans" jsonb NOT NULL,
	"sort_order" integer NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "day_plan_phrases" (
	"plan_id" bigint,
	"phrase_id" text,
	"sort_order" integer NOT NULL,
	CONSTRAINT "day_plan_phrases_pkey" PRIMARY KEY("plan_id","phrase_id")
);
--> statement-breakpoint
CREATE TABLE "day_plans" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "day_plans_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint NOT NULL,
	"date" date NOT NULL,
	"language" "learning_language" NOT NULL,
	"activity_id" text NOT NULL,
	"followed_up" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "day_plan_unique" UNIQUE("user_id","language","date","activity_id")
);
--> statement-breakpoint
CREATE TABLE "phrase_cards" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "phrase_cards_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint NOT NULL,
	"phrase_id" text NOT NULL,
	"stage" integer DEFAULT 0 NOT NULL,
	"due_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "phrase_card_unique" UNIQUE("user_id","phrase_id"),
	CONSTRAINT "phrase_card_stage" CHECK ("stage" >= 0)
);
--> statement-breakpoint
CREATE TABLE "phrase_reviews" (
	"card_id" bigint,
	"reviewed_on" date,
	"rating" "review_rating" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "phrase_reviews_pkey" PRIMARY KEY("card_id","reviewed_on")
);
--> statement-breakpoint
CREATE TABLE "used_phrases" (
	"user_id" bigint,
	"phrase_id" text,
	"used_on" date NOT NULL,
	CONSTRAINT "used_phrases_pkey" PRIMARY KEY("user_id","phrase_id")
);
--> statement-breakpoint
CREATE INDEX "activity_phrase_language_idx" ON "activity_phrases" ("language","activity_id");--> statement-breakpoint
CREATE INDEX "day_plan_phrase_phrase_idx" ON "day_plan_phrases" ("phrase_id");--> statement-breakpoint
ALTER TABLE "day_plan_phrases" ADD CONSTRAINT "day_plan_phrases_plan_id_day_plans_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "day_plans"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "day_plan_phrases" ADD CONSTRAINT "day_plan_phrases_phrase_id_activity_phrases_id_fkey" FOREIGN KEY ("phrase_id") REFERENCES "activity_phrases"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "day_plans" ADD CONSTRAINT "day_plans_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "phrase_cards" ADD CONSTRAINT "phrase_cards_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "phrase_cards" ADD CONSTRAINT "phrase_cards_phrase_id_activity_phrases_id_fkey" FOREIGN KEY ("phrase_id") REFERENCES "activity_phrases"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "phrase_reviews" ADD CONSTRAINT "phrase_reviews_card_id_phrase_cards_id_fkey" FOREIGN KEY ("card_id") REFERENCES "phrase_cards"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "used_phrases" ADD CONSTRAINT "used_phrases_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "used_phrases" ADD CONSTRAINT "used_phrases_phrase_id_activity_phrases_id_fkey" FOREIGN KEY ("phrase_id") REFERENCES "activity_phrases"("id") ON DELETE RESTRICT;