import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThan, Repository } from 'typeorm';
import type { RefreshTokenRecordDto } from '@app/contracts';
import { RefreshToken, RevokedTokenFamily } from './refresh-token.entity.js';

@Injectable()
export class RefreshTokenService {
  constructor(
    @InjectRepository(RefreshToken) private readonly tokens: Repository<RefreshToken>,
    @InjectRepository(RevokedTokenFamily) private readonly revoked: Repository<RevokedTokenFamily>,
  ) { }

  /** Used and expired tokens are returned too: TokenService checks them. */
  get(id: string) {
    return this.tokens.findOneBy({ id });
  }

  async save(record: RefreshTokenRecordDto) {
    const createdAt = new Date(record.createdAt);
    await this.tokens.insert({
      id: record.id,
      familyId: record.familyId,
      userId: record.userId,
      createdAt,
      expiresAt: new Date(record.expiresAt),
      familyExpiresAt: new Date(record.familyExpiresAt),
      usedAt: record.usedAt ? new Date(record.usedAt) : null,
      claims: (record.claims ?? null) as Record<string, any> | null,
    });
    await this.tokens.delete({ familyExpiresAt: LessThan(createdAt) });
    return true;
  }

  async markUsed(id: string, at: string) {
    const result = await this.tokens.update({ id, usedAt: IsNull() }, { usedAt: new Date(at) });
    return result.affected === 1;
  }

  async revokeFamily(familyId: string) {
    await this.revoked.createQueryBuilder().insert().values({ familyId }).orIgnore().execute();
    return true;
  }

  isFamilyRevoked(familyId: string) {
    return this.revoked.existsBy({ familyId });
  }

  async revokeUser(userId: string) {
    await this.tokens.query(
      'INSERT IGNORE INTO revoked_token_families (familyId, revokedAt) SELECT DISTINCT familyId, NOW(3) FROM refresh_tokens WHERE userId = ?',
      [userId],
    );
    return true;
  }
}
