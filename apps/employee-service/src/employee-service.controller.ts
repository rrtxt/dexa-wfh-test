import { Controller, Get } from '@nestjs/common';
import { EmployeeServiceService } from './employee-service.service.js';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EMPLOYEE_PATTERNS } from '@app/contracts'
import type { CreateEmployee } from '@app/contracts';

@Controller()
export class EmployeeServiceController {
  constructor(private readonly service: EmployeeServiceService) {}

  @MessagePattern(EMPLOYEE_PATTERNS.PING)
  ping() {
    return { service: 'employee', status: 'pong' };
  }

  @MessagePattern(EMPLOYEE_PATTERNS.CREATE)
  create(@Payload() data: CreateEmployee) { return this.service.create(data)}
}
