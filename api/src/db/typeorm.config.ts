import { join } from 'path';
import { DataSourceOptions } from 'typeorm';

/**
 * Configuración única de la base de datos, usada por la API y por la CLI de migraciones.
 * Todo sale de variables de entorno: el mismo código corre en local, en pruebas y en producción.
 */
export function opcionesBd(): DataSourceOptions {
  const usarSsl = process.env.DB_SSL === 'true';
  return {
    type: 'postgres',
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USER ?? 'lab',
    password: process.env.DB_PASSWORD ?? 'lab',
    database: process.env.DB_NAME ?? 'tareas',
    // Azure Database for PostgreSQL exige SSL. En local (Docker) va apagado.
    ssl: usarSsl ? { rejectUnauthorized: true } : false,
    entities: [join(__dirname, '..', '**', '*.entity.{ts,js}')],
    migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
    synchronize: false,
    extra: { max: Number(process.env.DB_POOL_MAX ?? 10) },
  };
}
