ALTER TABLE "users" ADD COLUMN "set_up_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "chat_rooms" ADD COLUMN "streak_days" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "chat_rooms" ADD COLUMN "streak_on" date;--> statement-breakpoint
ALTER TABLE "chat_rooms" ADD COLUMN "user_a_wrote_on" date;--> statement-breakpoint
ALTER TABLE "chat_rooms" ADD COLUMN "user_b_wrote_on" date;--> statement-breakpoint
ALTER TABLE "activity_phrases" ADD COLUMN "is_from_chat" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "activity_phrases" ALTER COLUMN "example_translation" DROP NOT NULL;--> statement-breakpoint
-- Only new learners are asked the first few questions.
UPDATE "users" SET "set_up_at" = "created_at";--> statement-breakpoint
-- Counts what was written before there were streaks. Days are in Vietnam time.
WITH "written" AS (
	SELECT "room_id", "sender_id", (("created_at" AT TIME ZONE 'UTC') + interval '7 hours')::date AS "day"
	FROM "chat_messages"
	GROUP BY 1, 2, 3
), "shared" AS (
	SELECT "room_id", "day", "day" - (row_number() OVER (PARTITION BY "room_id" ORDER BY "day"))::int AS "run"
	FROM "written"
	GROUP BY "room_id", "day"
	HAVING count(*) = 2
), "latest" AS (
	SELECT DISTINCT ON ("room_id") "room_id", count(*)::int AS "days", max("day") AS "last_day"
	FROM "shared"
	GROUP BY "room_id", "run"
	ORDER BY "room_id", max("day") DESC
)
UPDATE "chat_rooms" "room" SET
	"streak_days" = coalesce((SELECT "days" FROM "latest" WHERE "latest"."room_id" = "room"."id"), 0),
	"streak_on" = (SELECT "last_day" FROM "latest" WHERE "latest"."room_id" = "room"."id"),
	"user_a_wrote_on" = (SELECT max("day") FROM "written" WHERE "written"."room_id" = "room"."id" AND "written"."sender_id" = "room"."user_a_id"),
	"user_b_wrote_on" = (SELECT max("day") FROM "written" WHERE "written"."room_id" = "room"."id" AND "written"."sender_id" = "room"."user_b_id");
