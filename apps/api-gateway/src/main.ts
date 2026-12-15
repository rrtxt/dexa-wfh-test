import { NestFactory } from '@nestjs/core';
import { ApiGatewayModule } from './api-gateway.module.js';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule);
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  // The two web apps run on their own origins; defaults are their Vite dev servers.
  app.enableCors({
    origin: (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://localhost:5174').split(',').map((o) => o.trim()),
  });

  const config = new DocumentBuilder()
    .setTitle('WFH Attendance API')
    .setDescription('Employees log in and check in with a photo; HR admins manage employees and view attendance.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config), {
    swaggerOptions: { persistAuthorization: true },
  });

  await app.listen(Number(process.env.GATEWAY_PORT ?? 3000));
}
await bootstrap();
