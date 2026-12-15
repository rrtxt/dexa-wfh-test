import { Inject, Injectable } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { AuthenticationStorage } from '@nestjs/authentication';
import type { RefreshTokenRecord, RefreshTokenStore } from '@nestjs/authentication';
import { AUTH_PATTERNS, AUTH_SERVICE } from '@app/contracts';
import type { RefreshTokenRecordDto } from '@app/contracts';
import { sendRpc } from '../common/send-rpc.js';

export function reviveRefreshToken(r: RefreshTokenRecordDto): RefreshTokenRecord {
  return {
    id: r.id,
    familyId: r.familyId,
    userId: r.userId,
    createdAt: new Date(r.createdAt),
    expiresAt: new Date(r.expiresAt),
    familyExpiresAt: new Date(r.familyExpiresAt),
    ...(r.usedAt ? { usedAt: new Date(r.usedAt) } : {}),
    ...(r.claims ? { claims: r.claims } : {}),
  };
}

@Injectable()
export class RpcRefreshTokenStore implements RefreshTokenStore {
  constructor(@Inject(AUTH_SERVICE) private readonly auth: ClientProxy, storage: AuthenticationStorage) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string) {
    const record = await sendRpc<RefreshTokenRecordDto | null>(this.auth, AUTH_PATTERNS.RT_GET, { id });
    return record ? reviveRefreshToken(record) : undefined;
  }

  async saveRefreshToken(record: RefreshTokenRecord) {
    await sendRpc(this.auth, AUTH_PATTERNS.RT_SAVE, record);
  }

  markRefreshTokenUsed(id: string, at: Date) {
    return sendRpc<boolean>(this.auth, AUTH_PATTERNS.RT_MARK_USED, { id, at });
  }

  async revokeRefreshTokenFamily(familyId: string) {
    await sendRpc(this.auth, AUTH_PATTERNS.RT_REVOKE_FAMILY, { familyId });
  }

  isRefreshTokenFamilyRevoked(familyId: string) {
    return sendRpc<boolean>(this.auth, AUTH_PATTERNS.RT_IS_FAMILY_REVOKED, { familyId });
  }

  async revokeUserRefreshTokens(userId: string) {
    await sendRpc(this.auth, AUTH_PATTERNS.RT_REVOKE_USER, { userId });
  }
}
