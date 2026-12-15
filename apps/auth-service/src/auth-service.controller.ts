import { Controller } from '@nestjs/common';
import { AuthServiceService } from './auth-service.service.js';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AUTH_PATTERNS } from '@app/contracts';
import type { ChangePasswordPayload, CreateCredentials, LoginInput, UpdateCredentials } from '@app/contracts'

@Controller()
export class AuthServiceController {
  constructor(private readonly service: AuthServiceService) { }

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
  find(@Payload() { id }: { id: number }) {
    return this.service.find_user(id)
  }

  @MessagePattern(AUTH_PATTERNS.UPDATE_BY_EMPLOYEE)
  updateByEmployee(@Payload() { employeeId, changes }: { employeeId: number; changes: UpdateCredentials }) {
    return this.service.update_by_employee(employeeId, changes)
  }

  @MessagePattern(AUTH_PATTERNS.CHANGE_PASSWORD)
  changePassword(@Payload() data: ChangePasswordPayload) {
    return this.service.change_password(data)
  }
}
