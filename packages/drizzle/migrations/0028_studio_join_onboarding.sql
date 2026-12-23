CREATE TABLE "studio_join_onboarding" (
	"user_id" text PRIMARY KEY NOT NULL,
	"organization_id" text,
	"finished_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "studio_join_onboarding" ADD CONSTRAINT "studio_join_onboarding_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "studio_join_onboarding" ADD CONSTRAINT "studio_join_onboarding_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE set null ON UPDATE no action;