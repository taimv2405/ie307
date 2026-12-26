CREATE TABLE "chat_message_reactions" (
	"message_id" bigint,
	"user_id" bigint,
	"emoji" text NOT NULL,
	CONSTRAINT "chat_message_reactions_pkey" PRIMARY KEY("message_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "kind" text DEFAULT 'text' NOT NULL;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "media_id" text;--> statement-breakpoint
ALTER TABLE "chat_rooms" ADD COLUMN "user_a_last_read_id" bigint;--> statement-breakpoint
ALTER TABLE "chat_rooms" ADD COLUMN "user_b_last_read_id" bigint;--> statement-breakpoint
ALTER TABLE "chat_message_reactions" ADD CONSTRAINT "chat_message_reactions_message_id_chat_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "chat_messages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "chat_message_reactions" ADD CONSTRAINT "chat_message_reactions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
UPDATE "chat_rooms" SET "user_a_last_read_id" = "latest"."id", "user_b_last_read_id" = "latest"."id" FROM (SELECT "room_id", max("id") AS "id" FROM "chat_messages" GROUP BY "room_id") AS "latest" WHERE "latest"."room_id" = "chat_rooms"."id";
