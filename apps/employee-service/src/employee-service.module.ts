import { Module } from '@nestjs/common';
import { EmployeeServiceController } from './employee-service.controller.js';
import { EmployeeServiceService } from './employee-service.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Employee } from './employee.entity.js';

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
        database: c.get('EMPLOYEE_DB_NAME'),
        autoLoadEntities: true,
        synchronize: c.get('DB_SYNC') === 'true',
        timezone: 'Z',
        extra: {
          allowPublicKeyRetrieval: c.get('DB_ALLOW_PUBLIC_KEY_RETRIEVAL') === 'true',
        },
      }),
    }),
    TypeOrmModule.forFeature([Employee]),
  ],
  controllers: [EmployeeServiceController],
  providers: [EmployeeServiceService],
})
export class EmployeeServiceModule {}
