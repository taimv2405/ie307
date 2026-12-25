CREATE TABLE "word_lookups" (
	"id" text PRIMARY KEY,
	"sentence_id" bigint NOT NULL,
	"word_indexes" integer[] NOT NULL,
	"headword" text NOT NULL,
	"pronunciation" text,
	"meaning" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "word_lookups_sentence_id_word_indexes_unique" UNIQUE("sentence_id","word_indexes")
);
--> statement-breakpoint
ALTER TABLE "word_lookups" ADD CONSTRAINT "word_lookups_sentence_id_sentences_id_fkey" FOREIGN KEY ("sentence_id") REFERENCES "sentences"("id") ON DELETE CASCADE;