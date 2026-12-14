import { Controller, Get } from '@nestjs/common';
import { EmployeeServiceService } from './employee-service.service.js';
import { MessagePattern } from '@nestjs/microservices';
import { EMPLOYEE_PATTERNS } from '@app/contracts'

@Controller()
export class EmployeeServiceController {
  constructor(private readonly employeeServiceService: EmployeeServiceService) {}

  @Get()
  getHello(): string {
    return this.employeeServiceService.getHello();
  }

  @MessagePattern(EMPLOYEE_PATTERNS.PING)
  ping() {
    return { service: 'employee', status: 'pong' };
  }
}
