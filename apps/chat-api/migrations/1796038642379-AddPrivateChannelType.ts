import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * O tipo do Canal privado (spec da F03, "Conversas e participação"). O `CHECK` do nome por tipo e o
 * índice único do nome já contam com ele desde a F02. O `down` apaga à mão os Canais privados, que o
 * enum antigo não aceita, com as participações e as Mensagens deles.
 */
export class AddPrivateChannelType1796038642379 implements MigrationInterface {
    name = 'AddPrivateChannelType1796038642379'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TYPE "public"."conversations_type_enum" ADD VALUE 'private_channel'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // À mão.
        await queryRunner.query(`DELETE FROM "conversations" WHERE "type" = 'private_channel'`);
        await queryRunner.query(`CREATE TYPE "public"."conversations_type_enum_old" AS ENUM('public_channel')`);
        await queryRunner.query(`ALTER TABLE "conversations" ALTER COLUMN "type" TYPE "public"."conversations_type_enum_old" USING "type"::"text"::"public"."conversations_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."conversations_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."conversations_type_enum_old" RENAME TO "conversations_type_enum"`);
    }

}
