import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { opcionesBd } from './db/typeorm.config';
import { HealthController } from './health/health.controller';
import { TareaModule } from './tarea/tarea.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({ ...opcionesBd(), retryAttempts: 5, retryDelay: 3000 }),
    }),
    TareaModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}