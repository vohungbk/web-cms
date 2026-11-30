import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_settings_site_template" AS ENUM('business', 'portfolio');
  ALTER TABLE "site_settings" ADD COLUMN "site_template" "enum_site_settings_site_template" DEFAULT 'business' NOT NULL;
  ALTER TABLE "site_settings" ADD COLUMN "sections_services" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "sections_projects" boolean DEFAULT false;
  ALTER TABLE "site_settings" ADD COLUMN "sections_testimonials" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "sections_blog" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "site_template";
  ALTER TABLE "site_settings" DROP COLUMN "sections_services";
  ALTER TABLE "site_settings" DROP COLUMN "sections_projects";
  ALTER TABLE "site_settings" DROP COLUMN "sections_testimonials";
  ALTER TABLE "site_settings" DROP COLUMN "sections_blog";
  DROP TYPE "public"."enum_site_settings_site_template";`)
}
