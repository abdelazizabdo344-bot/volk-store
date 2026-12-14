CREATE TYPE "public"."link_status" AS ENUM('active', 'paused');--> statement-breakpoint
CREATE TYPE "public"."referral_state" AS ENUM('pending', 'credited', 'rejected', 'void');--> statement-breakpoint
ALTER TYPE "public"."credit_reason" ADD VALUE 'link_reward';--> statement-breakpoint
ALTER TYPE "public"."credit_reason" ADD VALUE 'link_reversal';--> statement-breakpoint
ALTER TYPE "public"."credit_reason" ADD VALUE 'link_spend';--> statement-breakpoint
ALTER TYPE "public"."credit_reason" ADD VALUE 'link_spend_refund';--> statement-breakpoint
ALTER TYPE "public"."credit_reason" ADD VALUE 'gift_redeem';--> statement-breakpoint
ALTER TYPE "public"."credit_reason" ADD VALUE 'gift_restore';--> statement-breakpoint
CREATE TABLE "referral_links" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"code" text NOT NULL,
	"status" "link_status" DEFAULT 'active' NOT NULL,
	"clicks" integer DEFAULT 0 NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"gifts_taken" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "referral_links_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "referral_programs" (
	"product_id" integer PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"credit_per_order" integer,
	"orders_for_gift" integer,
	"gift_shipping_payer" text DEFAULT 'customer' NOT NULL,
	"gift_shipping_cost" integer,
	"max_gifts" integer,
	"unit_cost" integer,
	"packaging" integer,
	"shipping_cost" integer,
	"return_rate_pct" integer,
	"return_cost" integer,
	"payment_fee" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD COLUMN "product_id" integer;--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD COLUMN "referral_link_id" integer;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "referral_link_id" integer;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "referral_credit" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "referral_state" "referral_state";--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "referral_flags" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "link_spend_link_id" integer;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "link_credit_used" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "link_progress_used" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "is_gift" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "delivered_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "returned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "referral_links" ADD CONSTRAINT "referral_links_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_links" ADD CONSTRAINT "referral_links_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_programs" ADD CONSTRAINT "referral_programs_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "referral_links_customer_product_uq" ON "referral_links" USING btree ("customer_id","product_id");--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_ledger" ADD CONSTRAINT "credit_ledger_referral_link_id_referral_links_id_fk" FOREIGN KEY ("referral_link_id") REFERENCES "public"."referral_links"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_referral_link_id_referral_links_id_fk" FOREIGN KEY ("referral_link_id") REFERENCES "public"."referral_links"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_link_spend_link_id_referral_links_id_fk" FOREIGN KEY ("link_spend_link_id") REFERENCES "public"."referral_links"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "credit_ledger_link_idx" ON "credit_ledger" USING btree ("referral_link_id");--> statement-breakpoint
CREATE INDEX "orders_referral_link_idx" ON "orders" USING btree ("referral_link_id");