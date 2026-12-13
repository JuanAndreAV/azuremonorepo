import { MigrationInterface, QueryRunner } from "typeorm";

export class EsquemaAnalitica1797177671650 implements MigrationInterface {

   public async up(q: QueryRunner): Promise<void> {
    // 1. Un esquema separado solo para análisis
    await q.query(`CREATE SCHEMA IF NOT EXISTS analitica`);

    // 2. Una vista con datos resumidos (sin títulos ni identificadores)
    await q.query(`
      CREATE OR REPLACE VIEW analitica.resumen_tareas AS
      SELECT creada_en::date                         AS dia,
             count(*)                                AS total,
             count(*) FILTER (WHERE completada)      AS completadas
      FROM public.tarea
      GROUP BY 1`);

    // 3. Un rol de grupo, sin inicio de sesión, solo con lectura de ese esquema
    await q.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_analitica') THEN
          CREATE ROLE app_analitica NOLOGIN;
        END IF;
      END $$`);
    await q.query(`GRANT USAGE ON SCHEMA analitica TO app_analitica`);
    await q.query(`GRANT SELECT ON ALL TABLES IN SCHEMA analitica TO app_analitica`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP VIEW IF EXISTS analitica.resumen_tareas`);
    await q.query(`REVOKE ALL ON SCHEMA analitica FROM app_analitica`);
    await q.query(`DROP SCHEMA IF EXISTS analitica`);
    await q.query(`DROP ROLE IF EXISTS app_analitica`);
  }
}
