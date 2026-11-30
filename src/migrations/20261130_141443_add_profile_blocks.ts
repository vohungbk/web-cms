import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "pages_blocks_skills_groups_skills" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar
  );
  
  CREATE TABLE "pages_blocks_skills_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar
  );
  
  CREATE TABLE "pages_blocks_skills" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "pages_blocks_experience_entries" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"role" varchar,
  	"organization" varchar,
  	"start_date" timestamp(3) with time zone,
  	"current" boolean DEFAULT false,
  	"end_date" timestamp(3) with time zone,
  	"description" varchar
  );
  
  CREATE TABLE "pages_blocks_experience" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_skills_groups_skills" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_skills_groups" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_skills" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_experience_entries" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"role" varchar,
  	"organization" varchar,
  	"start_date" timestamp(3) with time zone,
  	"current" boolean DEFAULT false,
  	"end_date" timestamp(3) with time zone,
  	"description" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_experience" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "site_settings" ADD COLUMN "sections_profile" boolean DEFAULT false;
  ALTER TABLE "pages_blocks_skills_groups_skills" ADD CONSTRAINT "pages_blocks_skills_groups_skills_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_skills_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_skills_groups" ADD CONSTRAINT "pages_blocks_skills_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_skills"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_skills" ADD CONSTRAINT "pages_blocks_skills_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_experience_entries" ADD CONSTRAINT "pages_blocks_experience_entries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_experience"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_experience" ADD CONSTRAINT "pages_blocks_experience_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_skills_groups_skills" ADD CONSTRAINT "_pages_v_blocks_skills_groups_skills_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_skills_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_skills_groups" ADD CONSTRAINT "_pages_v_blocks_skills_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_skills"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_skills" ADD CONSTRAINT "_pages_v_blocks_skills_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_experience_entries" ADD CONSTRAINT "_pages_v_blocks_experience_entries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_experience"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_experience" ADD CONSTRAINT "_pages_v_blocks_experience_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_skills_groups_skills_order_idx" ON "pages_blocks_skills_groups_skills" USING btree ("_order");
  CREATE INDEX "pages_blocks_skills_groups_skills_parent_id_idx" ON "pages_blocks_skills_groups_skills" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_skills_groups_order_idx" ON "pages_blocks_skills_groups" USING btree ("_order");
  CREATE INDEX "pages_blocks_skills_groups_parent_id_idx" ON "pages_blocks_skills_groups" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_skills_order_idx" ON "pages_blocks_skills" USING btree ("_order");
  CREATE INDEX "pages_blocks_skills_parent_id_idx" ON "pages_blocks_skills" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_skills_path_idx" ON "pages_blocks_skills" USING btree ("_path");
  CREATE INDEX "pages_blocks_experience_entries_order_idx" ON "pages_blocks_experience_entries" USING btree ("_order");
  CREATE INDEX "pages_blocks_experience_entries_parent_id_idx" ON "pages_blocks_experience_entries" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_experience_order_idx" ON "pages_blocks_experience" USING btree ("_order");
  CREATE INDEX "pages_blocks_experience_parent_id_idx" ON "pages_blocks_experience" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_experience_path_idx" ON "pages_blocks_experience" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_skills_groups_skills_order_idx" ON "_pages_v_blocks_skills_groups_skills" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_skills_groups_skills_parent_id_idx" ON "_pages_v_blocks_skills_groups_skills" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_skills_groups_order_idx" ON "_pages_v_blocks_skills_groups" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_skills_groups_parent_id_idx" ON "_pages_v_blocks_skills_groups" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_skills_order_idx" ON "_pages_v_blocks_skills" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_skills_parent_id_idx" ON "_pages_v_blocks_skills" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_skills_path_idx" ON "_pages_v_blocks_skills" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_experience_entries_order_idx" ON "_pages_v_blocks_experience_entries" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_experience_entries_parent_id_idx" ON "_pages_v_blocks_experience_entries" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_experience_order_idx" ON "_pages_v_blocks_experience" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_experience_parent_id_idx" ON "_pages_v_blocks_experience" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_experience_path_idx" ON "_pages_v_blocks_experience" USING btree ("_path");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_skills_groups_skills" CASCADE;
  DROP TABLE "pages_blocks_skills_groups" CASCADE;
  DROP TABLE "pages_blocks_skills" CASCADE;
  DROP TABLE "pages_blocks_experience_entries" CASCADE;
  DROP TABLE "pages_blocks_experience" CASCADE;
  DROP TABLE "_pages_v_blocks_skills_groups_skills" CASCADE;
  DROP TABLE "_pages_v_blocks_skills_groups" CASCADE;
  DROP TABLE "_pages_v_blocks_skills" CASCADE;
  DROP TABLE "_pages_v_blocks_experience_entries" CASCADE;
  DROP TABLE "_pages_v_blocks_experience" CASCADE;
  ALTER TABLE "site_settings" DROP COLUMN "sections_profile";`)
}
