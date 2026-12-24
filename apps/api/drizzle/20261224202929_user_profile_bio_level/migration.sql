ALTER TABLE "users" ADD COLUMN "bio" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "jlpt_level" text DEFAULT 'N5' NOT NULL;