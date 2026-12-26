CREATE TABLE "climb_bridges" (
	"user_id" bigint PRIMARY KEY,
	"started_at" timestamp with time zone NOT NULL,
	"partner_id" bigint,
	"partner_since" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "climb_floors" (
	"user_id" bigint,
	"floor" text,
	"points" integer DEFAULT 0 NOT NULL,
	"entered_at" timestamp with time zone NOT NULL,
	"cleared_at" timestamp with time zone,
	CONSTRAINT "climb_floors_pkey" PRIMARY KEY("user_id","floor")
);
--> statement-breakpoint
CREATE TABLE "climb_points" (
	"user_id" bigint,
	"key" text,
	"source" text NOT NULL,
	"partner_id" bigint,
	"points" integer NOT NULL,
	"earned_at" timestamp with time zone NOT NULL,
	CONSTRAINT "climb_points_pkey" PRIMARY KEY("user_id","key")
);
--> statement-breakpoint
CREATE TABLE "climb_wish_reports" (
	"wish_id" bigint,
	"user_id" bigint,
	CONSTRAINT "climb_wish_reports_pkey" PRIMARY KEY("wish_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "climb_wishes" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "climb_wishes_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint NOT NULL UNIQUE,
	"text" text NOT NULL,
	"color" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "climbers" (
	"user_id" bigint PRIMARY KEY,
	"floor" text NOT NULL
);
--> statement-breakpoint
CREATE INDEX "climb_floor_points_idx" ON "climb_floors" ("floor","points");--> statement-breakpoint
CREATE INDEX "climb_point_earned_idx" ON "climb_points" ("earned_at");--> statement-breakpoint
ALTER TABLE "climb_bridges" ADD CONSTRAINT "climb_bridges_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "climb_bridges" ADD CONSTRAINT "climb_bridges_partner_id_users_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "climb_floors" ADD CONSTRAINT "climb_floors_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "climb_points" ADD CONSTRAINT "climb_points_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "climb_points" ADD CONSTRAINT "climb_points_partner_id_users_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "climb_wish_reports" ADD CONSTRAINT "climb_wish_reports_wish_id_climb_wishes_id_fkey" FOREIGN KEY ("wish_id") REFERENCES "climb_wishes"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "climb_wish_reports" ADD CONSTRAINT "climb_wish_reports_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "climb_wishes" ADD CONSTRAINT "climb_wishes_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "climbers" ADD CONSTRAINT "climbers_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;