CREATE TABLE "chat_voice_audio" (
	"message_id" bigint PRIMARY KEY,
	"mime_type" text NOT NULL,
	"audio" bytea NOT NULL
);
--> statement-breakpoint
CREATE TABLE "game_results" (
	"id" uuid PRIMARY KEY,
	"room_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"player_a_id" bigint NOT NULL,
	"player_b_id" bigint NOT NULL,
	"winner_id" bigint,
	"end_reason" text NOT NULL,
	"player_a_score" integer NOT NULL,
	"player_b_score" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "push_tokens" (
	"token" text PRIMARY KEY,
	"user_id" bigint NOT NULL,
	"language" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "voice" jsonb;--> statement-breakpoint
CREATE INDEX "game_result_player_a_idx" ON "game_results" ("player_a_id");--> statement-breakpoint
CREATE INDEX "game_result_player_b_idx" ON "game_results" ("player_b_id");--> statement-breakpoint
CREATE INDEX "push_token_user_idx" ON "push_tokens" ("user_id");--> statement-breakpoint
ALTER TABLE "chat_voice_audio" ADD CONSTRAINT "chat_voice_audio_message_id_chat_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "chat_messages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "game_results" ADD CONSTRAINT "game_results_room_id_chat_rooms_id_fkey" FOREIGN KEY ("room_id") REFERENCES "chat_rooms"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "game_results" ADD CONSTRAINT "game_results_player_a_id_users_id_fkey" FOREIGN KEY ("player_a_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "game_results" ADD CONSTRAINT "game_results_player_b_id_users_id_fkey" FOREIGN KEY ("player_b_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "push_tokens" ADD CONSTRAINT "push_tokens_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;