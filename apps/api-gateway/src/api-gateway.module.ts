import { Module } from '@nestjs/common';
import { ApiGatewayController } from './api-gateway.controller.js';
import { ApiGatewayService } from './api-gateway.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsGlobalModule } from './clients.module.js';
import { EmployeesModule } from './employees/employees.module.js';
import { AuthModule } from './auth/auth.module.js';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { LocalDisk, StorageModule } from '@nestjs/storage'
import { AttendancesModule } from './attendances/attendances.module.js';
import { FilesModule } from './files/files.module.js';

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
    StorageModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        disks: {
          photos: new LocalDisk({
            root: c.get("UPLOAD_DIR", './uploads'),
            signedUrls: {
              baseUrl: `${c.getOrThrow('PUBLIC_API_URL')}/files`,
              keys: [c.getOrThrow('FILE_URL_SECRET')]
            }
          })
        }
      })
    }),
    EmployeesModule,
    AttendancesModule,
    FilesModule,
  ],
  controllers: [ApiGatewayController],
  providers: [ApiGatewayService],
})
export class ApiGatewayModule { }
