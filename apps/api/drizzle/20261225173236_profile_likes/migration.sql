CREATE TABLE "profile_likes" (
	"user_id" bigint,
	"liked_by_id" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_likes_pkey" PRIMARY KEY("user_id","liked_by_id")
);
--> statement-breakpoint
ALTER TABLE "profile_likes" ADD CONSTRAINT "profile_likes_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "profile_likes" ADD CONSTRAINT "profile_likes_liked_by_id_users_id_fkey" FOREIGN KEY ("liked_by_id") REFERENCES "users"("id") ON DELETE CASCADE;