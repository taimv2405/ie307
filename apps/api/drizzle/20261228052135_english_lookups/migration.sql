ALTER TABLE "sentences" ADD COLUMN "translation_en" text;--> statement-breakpoint
ALTER TABLE "word_lookups" ADD COLUMN "language" text DEFAULT 'vi';--> statement-breakpoint
ALTER TABLE "word_lookups" DROP CONSTRAINT "word_lookups_pkey";--> statement-breakpoint
ALTER TABLE "word_lookups" ADD PRIMARY KEY ("sentence_id","start","language");