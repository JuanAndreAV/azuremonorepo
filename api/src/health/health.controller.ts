import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';

/**
 * GET /health -> la usan la sonda de Container Apps (Fase 3) y la prueba de
 * disponibilidad de Application Insights (Fase 8). Responde 503 si la BD no contesta.
 */
@Controller('health')
export class HealthController {
  constructor(private readonly db: DataSource) {}

  @Get()
  async revisar() {
    try {
      await this.db.query('SELECT 1');
      return { status: 'ok', db: 'ok', version: process.env.APP_VERSION ?? 'local' };
    } catch {
      throw new ServiceUnavailableException({ status: 'error', db: 'sin conexión' });
    }
  }
}