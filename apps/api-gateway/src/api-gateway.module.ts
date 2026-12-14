import { Module } from '@nestjs/common';
import { ApiGatewayController } from './api-gateway.controller.js';
import { ApiGatewayService } from './api-gateway.service.js';
import { ConfigModule, ConfigService} from '@nestjs/config';
import { ClientsGlobalModule } from './clients.module.js';
import { EmployeesModule } from './employees/employees.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ClientsGlobalModule,
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        accessToken: { key: c.getOrThrow('JWT_SECRET'), ttl: '8h' },
        refreshToken: false
      }),
    }),
    AuthorizationModule.forRoot(),
    AuthModule,
    EmployeesModule,
  ],
  controllers: [ApiGatewayController],
  providers: [ApiGatewayService],
})
export class ApiGatewayModule {}
