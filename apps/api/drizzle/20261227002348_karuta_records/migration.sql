CREATE TABLE "karuta_records" (
	"user_id" bigint,
	"pair_id" text,
	"reads" integer DEFAULT 0 NOT NULL,
	"takes" integer DEFAULT 0 NOT NULL,
	"best_ms" integer,
	"last_read_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "karuta_records_pkey" PRIMARY KEY("user_id","pair_id")
);
--> statement-breakpoint
ALTER TABLE "karuta_records" ADD CONSTRAINT "karuta_records_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;