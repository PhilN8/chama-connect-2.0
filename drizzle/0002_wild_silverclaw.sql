CREATE TABLE "chama" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"type" text NOT NULL,
	"min_contribution_amount" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "chama_type_check" CHECK ("chama"."type" IN ('TABLE_BANKING', 'MERRY_GO_ROUND')),
	CONSTRAINT "chama_min_contribution_check" CHECK ("chama"."min_contribution_amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "chama_membership" (
	"id" text PRIMARY KEY NOT NULL,
	"chama_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"joined_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "chama_membership_role_check" CHECK ("chama_membership"."role" IN ('ADMIN', 'TREASURER', 'SECRETARY', 'MEMBER')),
	CONSTRAINT "chama_membership_status_check" CHECK ("chama_membership"."status" IN ('ACTIVE', 'PENDING', 'DEACTIVATED'))
);
--> statement-breakpoint
ALTER TABLE "chama_membership" ADD CONSTRAINT "chama_membership_chama_id_chama_id_fk" FOREIGN KEY ("chama_id") REFERENCES "public"."chama"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chama_membership" ADD CONSTRAINT "chama_membership_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "chama_membership_chama_user_unique" ON "chama_membership" USING btree ("chama_id","user_id");