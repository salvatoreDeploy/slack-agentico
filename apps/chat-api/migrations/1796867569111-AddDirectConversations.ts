import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * A Conversa direta (spec da F04, "Conversas e participação"): o tipo e o par das duas Pessoas no
 * `direct_key`, sem chave estrangeira, para ele continuar de pé quando uma delas é apagada. O índice
 * único parcial e o `CHECK` são escritos à mão. O `CHECK` compara o tipo como texto, porque o
 * Postgres não deixa usar o valor novo do enum na mesma transação do `ADD VALUE`. O `down` apaga à
 * mão as Conversas diretas, que o enum antigo não aceita, com as participações e as Mensagens delas.
 */
export class AddDirectConversations1796867569111 implements MigrationInterface {
    name = 'AddDirectConversations1796867569111'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TYPE "public"."conversations_type_enum" ADD VALUE 'direct_conversation'`);
        await queryRunner.query(`ALTER TABLE "conversations" ADD "direct_key" text`);
        // À mão. Uma Conversa direta por par.
        await queryRunner.query(`CREATE UNIQUE INDEX "conversations_direct_key_key" ON "conversations" ("direct_key") WHERE "direct_key" IS NOT NULL`);
        // À mão. A Conversa direta tem o par; o Canal não tem.
        await queryRunner.query(`ALTER TABLE "conversations" ADD CONSTRAINT "conversations_direct_key_by_type" CHECK ((("type")::text = 'direct_conversation') = ("direct_key" IS NOT NULL))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // À mão.
        await queryRunner.query(`DELETE FROM "conversations" WHERE "type" = 'direct_conversation'`);
        await queryRunner.query(`ALTER TABLE "conversations" DROP CONSTRAINT "conversations_direct_key_by_type"`);
        await queryRunner.query(`DROP INDEX "public"."conversations_direct_key_key"`);
        await queryRunner.query(`ALTER TABLE "conversations" DROP COLUMN "direct_key"`);
        await queryRunner.query(`CREATE TYPE "public"."conversations_type_enum_old" AS ENUM('public_channel', 'private_channel')`);
        await queryRunner.query(`ALTER TABLE "conversations" ALTER COLUMN "type" TYPE "public"."conversations_type_enum_old" USING "type"::"text"::"public"."conversations_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."conversations_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."conversations_type_enum_old" RENAME TO "conversations_type_enum"`);
    }

}
