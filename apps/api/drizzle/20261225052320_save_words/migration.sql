ALTER TABLE "activity_phrases" ADD COLUMN "user_id" bigint;--> statement-breakpoint
ALTER TABLE "activity_phrases" ADD COLUMN "reading_title" text;--> statement-breakpoint
ALTER TABLE "activity_phrases" ALTER COLUMN "activity_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "activity_phrases" ALTER COLUMN "usage" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "activity_phrases" ALTER COLUMN "grammar_pattern" DROP NOT NULL;--> statement-breakpoint
CREATE INDEX "activity_phrase_user_idx" ON "activity_phrases" ("user_id");--> statement-breakpoint
ALTER TABLE "activity_phrases" ADD CONSTRAINT "activity_phrases_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;