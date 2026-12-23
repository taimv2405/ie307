CREATE TABLE "custom_activities" (
	"id" uuid PRIMARY KEY,
	"user_id" bigint NOT NULL,
	"language" "learning_language" NOT NULL,
	"title" text NOT NULL,
	"emoji" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity_phrases" ADD COLUMN "custom_activity_id" uuid;--> statement-breakpoint
CREATE INDEX "activity_phrase_custom_activity_idx" ON "activity_phrases" ("custom_activity_id");--> statement-breakpoint
CREATE INDEX "custom_activity_user_idx" ON "custom_activities" ("user_id","language");--> statement-breakpoint
ALTER TABLE "activity_phrases" ADD CONSTRAINT "activity_phrases_custom_activity_id_custom_activities_id_fkey" FOREIGN KEY ("custom_activity_id") REFERENCES "custom_activities"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "custom_activities" ADD CONSTRAINT "custom_activities_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "day_plan_phrases" DROP CONSTRAINT "day_plan_phrases_phrase_id_activity_phrases_id_fkey", ADD CONSTRAINT "day_plan_phrases_phrase_id_activity_phrases_id_fkey" FOREIGN KEY ("phrase_id") REFERENCES "activity_phrases"("id");--> statement-breakpoint
ALTER TABLE "phrase_cards" DROP CONSTRAINT "phrase_cards_phrase_id_activity_phrases_id_fkey", ADD CONSTRAINT "phrase_cards_phrase_id_activity_phrases_id_fkey" FOREIGN KEY ("phrase_id") REFERENCES "activity_phrases"("id");--> statement-breakpoint
ALTER TABLE "used_phrases" DROP CONSTRAINT "used_phrases_phrase_id_activity_phrases_id_fkey", ADD CONSTRAINT "used_phrases_phrase_id_activity_phrases_id_fkey" FOREIGN KEY ("phrase_id") REFERENCES "activity_phrases"("id");