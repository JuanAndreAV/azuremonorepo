import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Todas las rutas quedan bajo /api, excepto /health (la usa la sonda de Azure).
  app.setGlobalPrefix('api', { exclude: ['health'] });

  // Valida y limpia los cuerpos de las peticiones según los DTO.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // En Azure, CORS_ORIGIN será la URL de Static Web Apps.
  const origenes = (process.env.CORS_ORIGIN ?? 'http://localhost:4200').split(',');
  app.enableCors({ origin: origenes });

  // Container Apps envía SIGTERM al apagar una réplica: cerramos conexiones con orden.
  app.enableShutdownHooks();

  const puerto = Number(process.env.PORT ?? 3000);
  await app.listen(puerto, '0.0.0.0');
  console.log(`API escuchando en el puerto ${puerto}`);
}
bootstrap();
