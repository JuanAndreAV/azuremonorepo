import { MigrationInterface, QueryRunner } from "typeorm";

export class AgregarCompletada1797092938105 implements MigrationInterface {
    name = 'AgregarCompletada1797092938105'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tarea" ADD "completada" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tarea" DROP COLUMN "completada"`);
    }

}
