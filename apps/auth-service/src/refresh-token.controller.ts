import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AUTH_PATTERNS } from '@app/contracts';
import type { RefreshTokenRecordDto } from '@app/contracts';
import { RefreshTokenService } from './refresh-token.service.js';

@Controller()
export class RefreshTokenController {
  constructor(private readonly tokens: RefreshTokenService) { }

  @MessagePattern(AUTH_PATTERNS.RT_GET)
  get(@Payload() { id }: { id: string }) {
    return this.tokens.get(id)
  }

  @MessagePattern(AUTH_PATTERNS.RT_SAVE)
  save(@Payload() record: RefreshTokenRecordDto) {
    return this.tokens.save(record)
  }

  @MessagePattern(AUTH_PATTERNS.RT_MARK_USED)
  markUsed(@Payload() { id, at }: { id: string; at: string }) {
    return this.tokens.markUsed(id, at)
  }

  @MessagePattern(AUTH_PATTERNS.RT_REVOKE_FAMILY)
  revokeFamily(@Payload() { familyId }: { familyId: string }) {
    return this.tokens.revokeFamily(familyId)
  }

  @MessagePattern(AUTH_PATTERNS.RT_IS_FAMILY_REVOKED)
  isFamilyRevoked(@Payload() { familyId }: { familyId: string }) {
    return this.tokens.isFamilyRevoked(familyId)
  }

  @MessagePattern(AUTH_PATTERNS.RT_REVOKE_USER)
  revokeUser(@Payload() { userId }: { userId: string }) {
    return this.tokens.revokeUser(userId)
  }
}
