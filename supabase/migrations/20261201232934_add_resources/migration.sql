CREATE TYPE "resource_category" AS ENUM('requirements', 'funding', 'faculty', 'events', 'other');--> statement-breakpoint
CREATE TABLE "resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"application_id" uuid,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"category" "resource_category" NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resources_web_url" CHECK ("url" ~* '^https?://')
);
--> statement-breakpoint
ALTER TABLE "resources" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "resources_user_idx" ON "resources" ("user_id");--> statement-breakpoint
CREATE INDEX "resources_application_idx" ON "resources" ("application_id");--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_user_id_profiles_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_application_id_applications_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE SET NULL;--> statement-breakpoint
CREATE POLICY "resources_owner_all" ON "resources" AS PERMISSIVE FOR ALL TO "authenticated" USING ("resources"."user_id" = (select auth.uid())) WITH CHECK ("resources"."user_id" = (select auth.uid()) and (
          "resources"."application_id" is null or exists (
            select 1 from public.applications as a
            where a.id = "resources"."application_id" and a.user_id = (select auth.uid())
          )
        ));