import { NestFactory } from '@nestjs/core';
import { EmployeeServiceModule } from './employee-service.module.js';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(EmployeeServiceModule, {
    transport: Transport.TCP,
    options: { host: '0.0.0.0', port: (Number(process.env.EMPLOYEE_PORT) ?? 4002)}
  })

  await app.listen();
}
await bootstrap();
