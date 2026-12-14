import { Controller, Get, Inject } from '@nestjs/common';
import { ATTENDANCE_PATTERNS, ATTENDANCE_SERVICE, AUTH_PATTERNS, AUTH_SERVICE, EMPLOYEE_PATTERNS, EMPLOYEE_SERVICE } from '@app/contracts';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { Public } from '@nestjs/authentication';

@Controller()
export class ApiGatewayController {
  constructor(
    @Inject(AUTH_SERVICE) private auth: ClientProxy,
    @Inject(EMPLOYEE_SERVICE) private employee: ClientProxy,
    @Inject(ATTENDANCE_SERVICE) private attendance: ClientProxy,
  ) {}

  @Public()
  @Get('ping')
  async ping() {
    return Promise.all([
      firstValueFrom(this.auth.send(AUTH_PATTERNS.PING, {})),
      firstValueFrom(this.employee.send(EMPLOYEE_PATTERNS.PING, {})),
      firstValueFrom(this.attendance.send(ATTENDANCE_PATTERNS.PING, {})),
    ]);
  }
}
