import { MigrationInterface, QueryRunner } from 'typeorm';

export class Inicial1764200000000 implements MigrationInterface {
  name = 'Inicial1764200000000';

  public async up(q: QueryRunner): Promise<void> {
    // gen_random_uuid() viene incluido desde PostgreSQL 13.
    await q.query(`
      CREATE TABLE tarea (
        id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        titulo     varchar(200) NOT NULL,
        creada_en  timestamptz  NOT NULL DEFAULT now()
      )`);
    await q.query(`INSERT INTO tarea (titulo) VALUES ('Mi primera tarea desde la migración')`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE tarea`);
  }
}
