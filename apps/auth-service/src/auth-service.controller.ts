import { Controller, Get } from '@nestjs/common';
import { AuthServiceService } from './auth-service.service.js';
import { MessagePattern, Payload } from '@nestjs/microservices';
import '@app/contracts'
import { AUTH_PATTERNS } from '@app/contracts';
import type { CreateCredentials, LoginInput } from '@app/contracts'

@Controller()
export class AuthServiceController {
  constructor(private readonly service: AuthServiceService) {}

  @MessagePattern(AUTH_PATTERNS.PING)
  ping() {
    return { service: 'auth', status: 'pong' };
  }

  @MessagePattern(AUTH_PATTERNS.CREATE_CREDENTIALS)
  create(@Payload() data: CreateCredentials) {
    return this.service.create_credentials(data)
  }

  @MessagePattern(AUTH_PATTERNS.VERIFY_CREDENTIALS)
  verify(@Payload() data: LoginInput) {
    return this.service.verify_credentials(data)
  }

  @MessagePattern(AUTH_PATTERNS.FIND_USER)
  find(@Payload() {id} : {id: number}) {
    return this.service.find_user(id)
  }
}
