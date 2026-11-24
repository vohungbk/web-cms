import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_hero" ALTER COLUMN "button_label" SET DEFAULT 'Contact us';
  ALTER TABLE "pages_blocks_hero" ALTER COLUMN "button_link" SET DEFAULT '/contact';
  ALTER TABLE "_pages_v_blocks_hero" ALTER COLUMN "button_label" SET DEFAULT 'Contact us';
  ALTER TABLE "_pages_v_blocks_hero" ALTER COLUMN "button_link" SET DEFAULT '/contact';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_hero" ALTER COLUMN "button_label" DROP DEFAULT;
  ALTER TABLE "pages_blocks_hero" ALTER COLUMN "button_link" DROP DEFAULT;
  ALTER TABLE "_pages_v_blocks_hero" ALTER COLUMN "button_label" DROP DEFAULT;
  ALTER TABLE "_pages_v_blocks_hero" ALTER COLUMN "button_link" DROP DEFAULT;`)
}
