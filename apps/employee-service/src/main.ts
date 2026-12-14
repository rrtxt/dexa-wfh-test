import { NestFactory } from '@nestjs/core';
import { EmployeeServiceModule } from './employee-service.module.js';

async function bootstrap() {
  const app = await NestFactory.create(EmployeeServiceModule);
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
