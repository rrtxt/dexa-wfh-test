import { NestFactory } from '@nestjs/core';
import { ApiGatewayModule } from './api-gateway.module.js';
import { StandardSchemaValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule);
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  await app.listen(Number(process.env.GATEWAY_PORT ?? 3000));
}
await bootstrap();
