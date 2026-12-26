CREATE TABLE "city_stamps" (
	"user_id" bigint,
	"city" text,
	"partner_id" bigint,
	"stamped_at" timestamp with time zone NOT NULL,
	CONSTRAINT "city_stamps_pkey" PRIMARY KEY("user_id","city")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "city_stamp_partner_idx" ON "city_stamps" ("user_id","partner_id");--> statement-breakpoint
ALTER TABLE "city_stamps" ADD CONSTRAINT "city_stamps_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "city_stamps" ADD CONSTRAINT "city_stamps_partner_id_users_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "users"("id") ON DELETE SET NULL;