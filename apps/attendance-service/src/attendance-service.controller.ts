import { Controller, Get } from '@nestjs/common';
import { AttendanceServiceService } from './attendance-service.service.js';
import { MessagePattern } from '@nestjs/microservices';
import { ATTENDANCE_PATTERNS } from '@app/contracts'

@Controller()
export class AttendanceServiceController {
  constructor(private readonly attendanceServiceService: AttendanceServiceService) {}

  @Get()
  getHello(): string {
    return this.attendanceServiceService.getHello();
  }

  @MessagePattern(ATTENDANCE_PATTERNS.PING)
  ping() {
    return { service: 'attendance', status: 'pong' };
  }
}
