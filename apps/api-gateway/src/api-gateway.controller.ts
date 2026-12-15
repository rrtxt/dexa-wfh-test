import { Controller, Get, Inject } from '@nestjs/common';
import { ATTENDANCE_PATTERNS, ATTENDANCE_SERVICE, AUTH_PATTERNS, AUTH_SERVICE, EMPLOYEE_PATTERNS, EMPLOYEE_SERVICE } from '@app/contracts';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { Public } from '@nestjs/authentication';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { ApiErrors } from './common/api-errors.decorator.js';

const pingSchema = z.array(z.object({ service: z.string(), status: z.string() }));

@ApiTags('health')
@Controller()
export class ApiGatewayController {
  constructor(
    @Inject(AUTH_SERVICE) private auth: ClientProxy,
    @Inject(EMPLOYEE_SERVICE) private employee: ClientProxy,
    @Inject(ATTENDANCE_SERVICE) private attendance: ClientProxy,
  ) {}

  @Public()
  @Get('ping')
  @ApiOperation({ summary: 'Check that the gateway reaches every service' })
  @ApiOkResponse({ standardSchema: pingSchema })
  @ApiErrors(503)
  async ping() {
    return Promise.all([
      firstValueFrom(this.auth.send(AUTH_PATTERNS.PING, {})),
      firstValueFrom(this.employee.send(EMPLOYEE_PATTERNS.PING, {})),
      firstValueFrom(this.attendance.send(ATTENDANCE_PATTERNS.PING, {})),
    ]);
  }
}
