CREATE TABLE "mary_games" (
	"id" uuid PRIMARY KEY,
	"room_id" uuid NOT NULL,
	"player_a_id" bigint NOT NULL,
	"player_b_id" bigint NOT NULL,
	"invited_by_id" bigint NOT NULL,
	"status" text NOT NULL,
	"revision" integer NOT NULL,
	"match" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mary_recordings" (
	"game_id" uuid,
	"round" integer,
	"receiver_id" bigint,
	"mime_type" text NOT NULL,
	"audio" bytea NOT NULL,
	CONSTRAINT "mary_recordings_pkey" PRIMARY KEY("game_id","round","receiver_id")
);
--> statement-breakpoint
CREATE INDEX "mary_game_room_idx" ON "mary_games" ("room_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "mary_game_open_room_idx" ON "mary_games" ("room_id") WHERE "status" in ('invited', 'playing');--> statement-breakpoint
CREATE INDEX "mary_game_player_a_idx" ON "mary_games" ("player_a_id");--> statement-breakpoint
CREATE INDEX "mary_game_player_b_idx" ON "mary_games" ("player_b_id");--> statement-breakpoint
ALTER TABLE "mary_games" ADD CONSTRAINT "mary_games_room_id_chat_rooms_id_fkey" FOREIGN KEY ("room_id") REFERENCES "chat_rooms"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "mary_games" ADD CONSTRAINT "mary_games_player_a_id_users_id_fkey" FOREIGN KEY ("player_a_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "mary_games" ADD CONSTRAINT "mary_games_player_b_id_users_id_fkey" FOREIGN KEY ("player_b_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "mary_recordings" ADD CONSTRAINT "mary_recordings_game_id_mary_games_id_fkey" FOREIGN KEY ("game_id") REFERENCES "mary_games"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "mary_recordings" ADD CONSTRAINT "mary_recordings_receiver_id_users_id_fkey" FOREIGN KEY ("receiver_id") REFERENCES "users"("id") ON DELETE CASCADE;