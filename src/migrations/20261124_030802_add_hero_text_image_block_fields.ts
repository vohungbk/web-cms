import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_image_with_text_image_position" AS ENUM('left', 'right');
  CREATE TYPE "public"."enum__pages_v_blocks_image_with_text_image_position" AS ENUM('left', 'right');
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "heading" varchar;
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "subheading" varchar;
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "image_id" integer;
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "button_label" varchar;
  ALTER TABLE "pages_blocks_hero" ADD COLUMN "button_link" varchar;
  ALTER TABLE "pages_blocks_rich_text" ADD COLUMN "content" jsonb;
  ALTER TABLE "pages_blocks_image_with_text" ADD COLUMN "image_id" integer;
  ALTER TABLE "pages_blocks_image_with_text" ADD COLUMN "heading" varchar;
  ALTER TABLE "pages_blocks_image_with_text" ADD COLUMN "text" varchar;
  ALTER TABLE "pages_blocks_image_with_text" ADD COLUMN "image_position" "enum_pages_blocks_image_with_text_image_position" DEFAULT 'left';
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "heading" varchar;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "subheading" varchar;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "image_id" integer;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "button_label" varchar;
  ALTER TABLE "_pages_v_blocks_hero" ADD COLUMN "button_link" varchar;
  ALTER TABLE "_pages_v_blocks_rich_text" ADD COLUMN "content" jsonb;
  ALTER TABLE "_pages_v_blocks_image_with_text" ADD COLUMN "image_id" integer;
  ALTER TABLE "_pages_v_blocks_image_with_text" ADD COLUMN "heading" varchar;
  ALTER TABLE "_pages_v_blocks_image_with_text" ADD COLUMN "text" varchar;
  ALTER TABLE "_pages_v_blocks_image_with_text" ADD COLUMN "image_position" "enum__pages_v_blocks_image_with_text_image_position" DEFAULT 'left';
  ALTER TABLE "pages_blocks_hero" ADD CONSTRAINT "pages_blocks_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_image_with_text" ADD CONSTRAINT "pages_blocks_image_with_text_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_hero" ADD CONSTRAINT "_pages_v_blocks_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_image_with_text" ADD CONSTRAINT "_pages_v_blocks_image_with_text_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_blocks_hero_image_idx" ON "pages_blocks_hero" USING btree ("image_id");
  CREATE INDEX "pages_blocks_image_with_text_image_idx" ON "pages_blocks_image_with_text" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_hero_image_idx" ON "_pages_v_blocks_hero" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_image_with_text_image_idx" ON "_pages_v_blocks_image_with_text" USING btree ("image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_hero" DROP CONSTRAINT "pages_blocks_hero_image_id_media_id_fk";
  
  ALTER TABLE "pages_blocks_image_with_text" DROP CONSTRAINT "pages_blocks_image_with_text_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_hero" DROP CONSTRAINT "_pages_v_blocks_hero_image_id_media_id_fk";
  
  ALTER TABLE "_pages_v_blocks_image_with_text" DROP CONSTRAINT "_pages_v_blocks_image_with_text_image_id_media_id_fk";
  
  DROP INDEX "pages_blocks_hero_image_idx";
  DROP INDEX "pages_blocks_image_with_text_image_idx";
  DROP INDEX "_pages_v_blocks_hero_image_idx";
  DROP INDEX "_pages_v_blocks_image_with_text_image_idx";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "heading";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "subheading";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "image_id";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "button_label";
  ALTER TABLE "pages_blocks_hero" DROP COLUMN "button_link";
  ALTER TABLE "pages_blocks_rich_text" DROP COLUMN "content";
  ALTER TABLE "pages_blocks_image_with_text" DROP COLUMN "image_id";
  ALTER TABLE "pages_blocks_image_with_text" DROP COLUMN "heading";
  ALTER TABLE "pages_blocks_image_with_text" DROP COLUMN "text";
  ALTER TABLE "pages_blocks_image_with_text" DROP COLUMN "image_position";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "heading";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "subheading";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "image_id";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "button_label";
  ALTER TABLE "_pages_v_blocks_hero" DROP COLUMN "button_link";
  ALTER TABLE "_pages_v_blocks_rich_text" DROP COLUMN "content";
  ALTER TABLE "_pages_v_blocks_image_with_text" DROP COLUMN "image_id";
  ALTER TABLE "_pages_v_blocks_image_with_text" DROP COLUMN "heading";
  ALTER TABLE "_pages_v_blocks_image_with_text" DROP COLUMN "text";
  ALTER TABLE "_pages_v_blocks_image_with_text" DROP COLUMN "image_position";
  DROP TYPE "public"."enum_pages_blocks_image_with_text_image_position";
  DROP TYPE "public"."enum__pages_v_blocks_image_with_text_image_position";`)
}
