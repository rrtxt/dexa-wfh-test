import { Module } from '@nestjs/common';
import { AttendanceServiceController } from './attendance-service.controller.js';
import { AttendanceServiceService } from './attendance-service.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Attendance } from './attendance.entity.js';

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
      database: c.get('ATTENDANCE_DB_NAME'),
      autoLoadEntities: true,
      synchronize: c.get('DB_SYNC') === 'true',
      timezone: 'Z',
      extra: {
        allowPublicKeyRetrieval: c.get('DB_ALLOW_PUBLIC_KEY_RETRIEVAL') === 'true',
      },
    }),
  }),
  TypeOrmModule.forFeature([Attendance]),
  ],
  controllers: [AttendanceServiceController],
  providers: [AttendanceServiceService],
})
export class AttendanceServiceModule { }
