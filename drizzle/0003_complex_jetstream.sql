CREATE TABLE "invitation" (
	"id" text PRIMARY KEY NOT NULL,
	"chama_id" text NOT NULL,
	"email" text NOT NULL,
	"role" text NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"invited_by_id" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "invitation_role_check" CHECK ("invitation"."role" IN ('ADMIN', 'TREASURER', 'SECRETARY', 'MEMBER')),
	CONSTRAINT "invitation_status_check" CHECK ("invitation"."status" IN ('PENDING', 'ACCEPTED', 'EXPIRED'))
);
--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_chama_id_chama_id_fk" FOREIGN KEY ("chama_id") REFERENCES "public"."chama"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_invited_by_id_user_id_fk" FOREIGN KEY ("invited_by_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "invitation_pending_chama_email_unique" ON "invitation" USING btree ("chama_id","email") WHERE "invitation"."status" = 'PENDING';