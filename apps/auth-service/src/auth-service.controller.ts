import { Controller, Get } from '@nestjs/common';
import { AuthServiceService } from './auth-service.service.js';
import { MessagePattern } from '@nestjs/microservices';
import '@app/contracts'
import { AUTH_PATTERNS } from '@app/contracts';

@Controller()
export class AuthServiceController {
  constructor(private readonly authServiceService: AuthServiceService) {}

  @Get()
  getHello(): string {
    return this.authServiceService.getHello();
  }

  @MessagePattern(AUTH_PATTERNS.PING)
  ping() {
    return { service: 'auth', status: 'pong' };
  }
}
