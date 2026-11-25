import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "contact_rate_limits" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"client_hash" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "contact_rate_limits_id" integer;
  CREATE INDEX "contact_rate_limits_client_hash_idx" ON "contact_rate_limits" USING btree ("client_hash");
  CREATE INDEX "contact_rate_limits_updated_at_idx" ON "contact_rate_limits" USING btree ("updated_at");
  CREATE INDEX "contact_rate_limits_created_at_idx" ON "contact_rate_limits" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_contact_rate_limits_fk" FOREIGN KEY ("contact_rate_limits_id") REFERENCES "public"."contact_rate_limits"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_contact_rate_limits_id_idx" ON "payload_locked_documents_rels" USING btree ("contact_rate_limits_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "contact_rate_limits" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "contact_rate_limits" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_contact_rate_limits_fk";
  
  DROP INDEX "payload_locked_documents_rels_contact_rate_limits_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "contact_rate_limits_id";`)
}
