import { Module } from '@nestjs/common';
import { AuthServiceController } from './auth-service.controller.js';
import { AuthServiceService } from './auth-service.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseOptions } from './database/database.options.js';
import { User } from './auth.entity.js';
import { RefreshToken, RevokedTokenFamily } from './refresh-token.entity.js';
import { RefreshTokenController } from './refresh-token.controller.js';
import { RefreshTokenService } from './refresh-token.service.js';
import { PasswordHasher } from '@nestjs/authentication'
import { ClientsModule, Transport } from '@nestjs/microservices';
import { EMPLOYEE_SERVICE } from '@app/contracts';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }),
  TypeOrmModule.forRootAsync({
    inject: [ConfigService],
    useFactory: (c: ConfigService) => ({
      ...databaseOptions((key) => c.get(key)),
      // Apply pending migrations on startup, before any provider touches the tables.
      migrationsRun: true,
    }),
  }),
  TypeOrmModule.forFeature([User, RefreshToken, RevokedTokenFamily]),
  // Only used to give the seeded admin an employee record.
  ClientsModule.registerAsync([{
    name: EMPLOYEE_SERVICE,
    inject: [ConfigService],
    useFactory: (c: ConfigService) => ({
      transport: Transport.TCP,
      options: { host: c.get('EMPLOYEE_HOST'), port: Number(c.get('EMPLOYEE_PORT')) },
    }),
  }]),
  ],
  controllers: [AuthServiceController, RefreshTokenController],
  providers: [AuthServiceService, RefreshTokenService, { provide: PasswordHasher, useValue: new PasswordHasher() }],
})
export class AuthServiceModule { }
