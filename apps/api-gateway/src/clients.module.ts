import { Global, Module } from "@nestjs/common";
import { ClientsModule, Transport } from "@nestjs/microservices";
import {EMPLOYEE_SERVICE, ATTENDANCE_SERVICE, AUTH_SERVICE} from '@app/contracts'
import { ConfigService } from "@nestjs/config";

@Global()
@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: EMPLOYEE_SERVICE,
        inject: [ConfigService],
        useFactory: (c: ConfigService) => ({
          transport: Transport.TCP,
          options: { host: c.get("EMPLOYEE_HOST"), port: Number(c.get('EMPLOYEE_PORT'))},
        }),
      },
      {
        name: ATTENDANCE_SERVICE,
        inject: [ConfigService],
        useFactory: (c: ConfigService) => ({
          transport: Transport.TCP,
          options: { host: c.get("ATTENDANCE_HOST"), port: Number(c.get('ATTENDANCE_PORT'))},
        }),
      },
      {
        name: AUTH_SERVICE,
        inject: [ConfigService],
        useFactory: (c: ConfigService) => ({
          transport: Transport.TCP,
          options: { host: c.get("AUTH_HOST"), port: Number(c.get('AUTH_PORT'))},
        }),
      },
    ])
  ],
  exports: [ClientsModule],
})
export class ClientsGlobalModule{}
