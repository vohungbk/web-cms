import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_services_list_mode" AS ENUM('all', 'featured');
  CREATE TYPE "public"."enum__pages_v_blocks_services_list_mode" AS ENUM('all', 'featured');
  CREATE TABLE "pages_blocks_testimonials_entries" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"quote" varchar,
  	"name" varchar,
  	"role_or_company" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_testimonials_entries" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"quote" varchar,
  	"name" varchar,
  	"role_or_company" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "pages_blocks_services_list" ADD COLUMN "heading" varchar;
  ALTER TABLE "pages_blocks_services_list" ADD COLUMN "mode" "enum_pages_blocks_services_list_mode" DEFAULT 'all';
  ALTER TABLE "pages_blocks_featured_posts" ADD COLUMN "heading" varchar;
  ALTER TABLE "pages_blocks_cta" ADD COLUMN "heading" varchar;
  ALTER TABLE "pages_blocks_cta" ADD COLUMN "text" varchar;
  ALTER TABLE "pages_blocks_cta" ADD COLUMN "button_label" varchar;
  ALTER TABLE "pages_blocks_cta" ADD COLUMN "button_link" varchar;
  ALTER TABLE "_pages_v_blocks_services_list" ADD COLUMN "heading" varchar;
  ALTER TABLE "_pages_v_blocks_services_list" ADD COLUMN "mode" "enum__pages_v_blocks_services_list_mode" DEFAULT 'all';
  ALTER TABLE "_pages_v_blocks_featured_posts" ADD COLUMN "heading" varchar;
  ALTER TABLE "_pages_v_blocks_cta" ADD COLUMN "heading" varchar;
  ALTER TABLE "_pages_v_blocks_cta" ADD COLUMN "text" varchar;
  ALTER TABLE "_pages_v_blocks_cta" ADD COLUMN "button_label" varchar;
  ALTER TABLE "_pages_v_blocks_cta" ADD COLUMN "button_link" varchar;
  ALTER TABLE "pages_blocks_testimonials_entries" ADD CONSTRAINT "pages_blocks_testimonials_entries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_testimonials"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_testimonials_entries" ADD CONSTRAINT "_pages_v_blocks_testimonials_entries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_testimonials"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_testimonials_entries_order_idx" ON "pages_blocks_testimonials_entries" USING btree ("_order");
  CREATE INDEX "pages_blocks_testimonials_entries_parent_id_idx" ON "pages_blocks_testimonials_entries" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_testimonials_entries_order_idx" ON "_pages_v_blocks_testimonials_entries" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_testimonials_entries_parent_id_idx" ON "_pages_v_blocks_testimonials_entries" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_testimonials_entries" CASCADE;
  DROP TABLE "_pages_v_blocks_testimonials_entries" CASCADE;
  ALTER TABLE "pages_blocks_services_list" DROP COLUMN "heading";
  ALTER TABLE "pages_blocks_services_list" DROP COLUMN "mode";
  ALTER TABLE "pages_blocks_featured_posts" DROP COLUMN "heading";
  ALTER TABLE "pages_blocks_cta" DROP COLUMN "heading";
  ALTER TABLE "pages_blocks_cta" DROP COLUMN "text";
  ALTER TABLE "pages_blocks_cta" DROP COLUMN "button_label";
  ALTER TABLE "pages_blocks_cta" DROP COLUMN "button_link";
  ALTER TABLE "_pages_v_blocks_services_list" DROP COLUMN "heading";
  ALTER TABLE "_pages_v_blocks_services_list" DROP COLUMN "mode";
  ALTER TABLE "_pages_v_blocks_featured_posts" DROP COLUMN "heading";
  ALTER TABLE "_pages_v_blocks_cta" DROP COLUMN "heading";
  ALTER TABLE "_pages_v_blocks_cta" DROP COLUMN "text";
  ALTER TABLE "_pages_v_blocks_cta" DROP COLUMN "button_label";
  ALTER TABLE "_pages_v_blocks_cta" DROP COLUMN "button_link";
  DROP TYPE "public"."enum_pages_blocks_services_list_mode";
  DROP TYPE "public"."enum__pages_v_blocks_services_list_mode";`)
}
