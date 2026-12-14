import { NestFactory } from '@nestjs/core';
import { AttendanceServiceModule } from './attendance-service.module.js';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AttendanceServiceModule, {
    transport: Transport.TCP,
    options: {
      host: '0.0.0.0',
      port: process.env.ATTENDANCE_PORT
       ? Number(process.env.ATTENDANCE_PORT)
        : 4003
    }
  })

  await app.listen();
}
await bootstrap();
