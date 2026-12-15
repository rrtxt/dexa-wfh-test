import { Controller } from '@nestjs/common';
import { AttendanceServiceService } from './attendance-service.service.js';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ATTENDANCE_PATTERNS, } from '@app/contracts'
import type { CreateAttendance, ListAttendanceQuery } from '@app/contracts'

@Controller()
export class AttendanceServiceController {
  constructor(private readonly service: AttendanceServiceService) { }

  @MessagePattern(ATTENDANCE_PATTERNS.PING)
  ping() {
    return { service: 'attendance', status: 'pong' };
  }

  @MessagePattern(ATTENDANCE_PATTERNS.CREATE)
  create(@Payload() data: CreateAttendance) {
    return this.service.create(data)
  }

  @MessagePattern(ATTENDANCE_PATTERNS.FIND_ALL)
  find_all(@Payload() query: ListAttendanceQuery) {
    return this.service.find_all(query)
  }
}
