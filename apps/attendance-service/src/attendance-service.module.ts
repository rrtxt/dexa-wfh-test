import { Module } from '@nestjs/common';
import { AttendanceServiceController } from './attendance-service.controller.js';
import { AttendanceServiceService } from './attendance-service.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseOptions } from './database/database.options.js';
import { Attendance } from './attendance.entity.js';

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
  TypeOrmModule.forFeature([Attendance]),
  ],
  controllers: [AttendanceServiceController],
  providers: [AttendanceServiceService],
})
export class AttendanceServiceModule { }
