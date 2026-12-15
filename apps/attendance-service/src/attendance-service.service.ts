import { AuthUser, CreateAttendance, createAttendanceSchema } from '@app/contracts';
import { Injectable } from '@nestjs/common';
import { Attendance } from './attendance.entity.js';
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm';

@Injectable()
export class AttendanceServiceService {
  constructor(@InjectRepository(Attendance) private readonly attendances: Repository<Attendance>) { }

  async create(user: AuthUser, data: CreateAttendance) {
    try {
      return user
      // return await this.attendances.save(this.attendances.create());
    } catch (e) {

    }
  }
}
