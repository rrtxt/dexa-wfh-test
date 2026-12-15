import { Module } from '@nestjs/common';
import { AuthServiceController } from './auth-service.controller.js';
import { AuthServiceService } from './auth-service.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm';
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
      type: 'mysql',
      host: c.get('DB_HOST'),
      port: Number(c.get('DB_PORT')),
      username: c.get('DB_USER'),
      password: c.get('DB_PASSWORD'),
      database: c.get('AUTH_DB_NAME'),
      autoLoadEntities: true,
      synchronize: c.get('DB_SYNC') === 'true',
      timezone: 'Z',
      extra: {
        allowPublicKeyRetrieval: c.get('DB_ALLOW_PUBLIC_KEY_RETRIEVAL') === 'true',
      },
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
