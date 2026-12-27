UPDATE "phrase_cards" SET "removed_at" = now()
FROM "activity_phrases"
WHERE "activity_phrases"."id" = "phrase_cards"."phrase_id"
	AND "phrase_cards"."removed_at" IS NULL
	AND "activity_phrases"."id" LIKE 'lookup-%'
	AND "activity_phrases"."example_text" ~ '[\u3041-\u3096\u30a1-\u30fa\u4e00-\u9fff]'
	AND strpos(lower("activity_phrases"."example_text"), lower("activity_phrases"."text")) = 0;--> statement-breakpoint
DELETE FROM "word_lookups";--> statement-breakpoint
ALTER TABLE "word_lookups" DROP CONSTRAINT "word_lookups_sentence_id_word_indexes_unique";--> statement-breakpoint
ALTER TABLE "word_lookups" ADD COLUMN "start" integer;--> statement-breakpoint
ALTER TABLE "word_lookups" ADD COLUMN "phrase_id" text;--> statement-breakpoint
ALTER TABLE "word_lookups" DROP COLUMN "id";--> statement-breakpoint
ALTER TABLE "word_lookups" DROP COLUMN "word_indexes";--> statement-breakpoint
ALTER TABLE "word_lookups" DROP COLUMN "headword";--> statement-breakpoint
ALTER TABLE "word_lookups" DROP COLUMN "pronunciation";--> statement-breakpoint
ALTER TABLE "word_lookups" ADD PRIMARY KEY ("sentence_id","start");--> statement-breakpoint
ALTER TABLE "word_lookups" ALTER COLUMN "meaning" SET NOT NULL;