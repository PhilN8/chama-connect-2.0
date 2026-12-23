CREATE TABLE "contribution" (
	"id" text PRIMARY KEY NOT NULL,
	"chama_id" text NOT NULL,
	"user_id" text NOT NULL,
	"amount" integer NOT NULL,
	"payment_method" text NOT NULL,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "contribution_amount_check" CHECK ("contribution"."amount" > 0),
	CONSTRAINT "contribution_payment_method_check" CHECK ("contribution"."payment_method" IN ('CASH', 'MPESA')),
	CONSTRAINT "contribution_status_check" CHECK ("contribution"."status" IN ('PENDING', 'VERIFIED', 'REJECTED', 'SELF_VERIFIED'))
);
--> statement-breakpoint
ALTER TABLE "contribution" ADD CONSTRAINT "contribution_chama_id_chama_id_fk" FOREIGN KEY ("chama_id") REFERENCES "public"."chama"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contribution" ADD CONSTRAINT "contribution_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;