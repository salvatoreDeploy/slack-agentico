import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * A extensão `unaccent`, da busca de Pessoas, que não diferencia acentos (spec da F03, "Busca de
 * Pessoas"). Escrita à mão: o TypeORM não gera extensão. A `unaccent` é confiável, e o dono do
 * banco a cria sem superusuário.
 */
export class AddUnaccentExtension1796400000000 implements MigrationInterface {
    name = 'AddUnaccentExtension1796400000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "unaccent"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP EXTENSION IF EXISTS "unaccent"`);
    }

}
