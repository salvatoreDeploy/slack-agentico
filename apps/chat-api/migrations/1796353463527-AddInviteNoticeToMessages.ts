import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * O Aviso no histórico na tabela das Mensagens (spec da F03, "Aviso no histórico"; ADR 0026).
 * Gerada pelo TypeORM, que recriava sem motivo a chave estrangeira do autor e a única do autor com
 * o `client_message_id`, só por mudarem a nulidade das colunas: as duas ficam como estão. O `down`
 * apaga à mão os Avisos, que as colunas não nulas não aceitam.
 */
export class AddInviteNoticeToMessages1796353463527 implements MigrationInterface {
    name = 'AddInviteNoticeToMessages1796353463527'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."messages_kind_enum" AS ENUM('text', 'invite')`);
        await queryRunner.query(`ALTER TABLE "messages" ADD "kind" "public"."messages_kind_enum" NOT NULL DEFAULT 'text'`);
        await queryRunner.query(`ALTER TABLE "messages" ADD "notice" jsonb`);
        await queryRunner.query(`ALTER TABLE "messages" ALTER COLUMN "author_person_id" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "messages" ALTER COLUMN "client_message_id" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "messages" ALTER COLUMN "body" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "messages" ADD CONSTRAINT "messages_columns_by_kind" CHECK ((((kind = 'text') AND (author_person_id IS NOT NULL) AND (client_message_id IS NOT NULL) AND (body IS NOT NULL) AND (notice IS NULL)) OR ((kind = 'invite') AND (author_person_id IS NULL) AND (client_message_id IS NULL) AND (body IS NULL) AND (notice IS NOT NULL))))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // À mão.
        await queryRunner.query(`DELETE FROM "messages" WHERE "kind" = 'invite'`);
        await queryRunner.query(`ALTER TABLE "messages" DROP CONSTRAINT "messages_columns_by_kind"`);
        await queryRunner.query(`ALTER TABLE "messages" ALTER COLUMN "body" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "messages" ALTER COLUMN "client_message_id" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "messages" ALTER COLUMN "author_person_id" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "notice"`);
        await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "kind"`);
        await queryRunner.query(`DROP TYPE "public"."messages_kind_enum"`);
    }

}
