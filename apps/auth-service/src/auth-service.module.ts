import { Module } from '@nestjs/common';
import { AuthServiceController } from './auth-service.controller.js';
import { AuthServiceService } from './auth-service.service.js';
import {ConfigModule, ConfigService} from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './auth.entity.js';
import { PasswordHasher } from '@nestjs/authentication'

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
    TypeOrmModule.forFeature([User]),
  ],
  controllers: [AuthServiceController],
  providers: [AuthServiceService, {provide: PasswordHasher, useValue: new PasswordHasher()}],
})
export class AuthServiceModule {}
