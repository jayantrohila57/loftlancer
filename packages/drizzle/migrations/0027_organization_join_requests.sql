CREATE TABLE "organization_join_request" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"user_id" text NOT NULL,
	"message" text,
	"status" varchar(16) DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_at" timestamp with time zone,
	"reviewed_by" text
);
--> statement-breakpoint
ALTER TABLE "organization_join_request" ADD CONSTRAINT "organization_join_request_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_join_request" ADD CONSTRAINT "organization_join_request_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_join_request" ADD CONSTRAINT "organization_join_request_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "organization_join_request_org_user_uidx" ON "organization_join_request" USING btree ("organization_id","user_id");--> statement-breakpoint
CREATE INDEX "organization_join_request_org_status_idx" ON "organization_join_request" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "organization_join_request_user_created_idx" ON "organization_join_request" USING btree ("user_id","created_at");