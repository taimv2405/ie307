-- Learners who met several times had a chat for each time. The newest open one
-- takes over everything that was written and played in the others.
CREATE TEMPORARY TABLE "chat_room_merge" ON COMMIT DROP AS
SELECT
	"id",
	first_value("id") OVER (
		PARTITION BY least("user_a_id", "user_b_id"), greatest("user_a_id", "user_b_id")
		ORDER BY ("status" = 'active') DESC, "updated_at" DESC, "id"
	) AS "kept_id"
FROM "chat_rooms";--> statement-breakpoint
UPDATE "chat_messages" SET "room_id" = "merge"."kept_id"
FROM "chat_room_merge" "merge"
WHERE "chat_messages"."room_id" = "merge"."id" AND "merge"."id" <> "merge"."kept_id";--> statement-breakpoint
UPDATE "game_results" SET "room_id" = "merge"."kept_id"
FROM "chat_room_merge" "merge"
WHERE "game_results"."room_id" = "merge"."id" AND "merge"."id" <> "merge"."kept_id";--> statement-breakpoint
UPDATE "user_reports" SET "room_id" = "merge"."kept_id"
FROM "chat_room_merge" "merge"
WHERE "user_reports"."room_id" = "merge"."id" AND "merge"."id" <> "merge"."kept_id";--> statement-breakpoint
UPDATE "chat_rooms" "kept" SET
	"created_at" = "joined"."created_at",
	"user_a_last_read_id" = "joined"."user_a_last_read_id",
	"user_b_last_read_id" = "joined"."user_b_last_read_id"
FROM (
	SELECT
		"merge"."kept_id",
		min("room"."created_at") AS "created_at",
		max(CASE WHEN "room"."user_a_id" = "first"."user_a_id" THEN "room"."user_a_last_read_id" ELSE "room"."user_b_last_read_id" END) AS "user_a_last_read_id",
		max(CASE WHEN "room"."user_b_id" = "first"."user_b_id" THEN "room"."user_b_last_read_id" ELSE "room"."user_a_last_read_id" END) AS "user_b_last_read_id"
	FROM "chat_room_merge" "merge"
	JOIN "chat_rooms" "room" ON "room"."id" = "merge"."id"
	JOIN "chat_rooms" "first" ON "first"."id" = "merge"."kept_id"
	GROUP BY "merge"."kept_id"
) "joined"
WHERE "kept"."id" = "joined"."kept_id";--> statement-breakpoint
DELETE FROM "chat_rooms" USING "chat_room_merge" "merge"
WHERE "chat_rooms"."id" = "merge"."id" AND "merge"."id" <> "merge"."kept_id";--> statement-breakpoint
CREATE UNIQUE INDEX "chat_room_pair_idx" ON "chat_rooms" (least("user_a_id", "user_b_id"),greatest("user_a_id", "user_b_id"));
