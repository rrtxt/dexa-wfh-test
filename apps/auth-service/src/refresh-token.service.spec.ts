import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { IsNull, LessThan } from 'typeorm';
import type { RefreshTokenRecordDto } from '@app/contracts';
import { RefreshTokenService } from './refresh-token.service.js';
import { RefreshToken, RevokedTokenFamily } from './refresh-token.entity.js';

// A record as it arrives from the gateway over TCP: Dates are ISO strings.
const record: RefreshTokenRecordDto = {
  id: 'hash-1',
  familyId: 'fam-1',
  userId: '5',
  createdAt: '2026-12-15T08:00:00.000Z',
  expiresAt: '2026-12-15T16:00:00.000Z',
  familyExpiresAt: '2026-12-22T08:00:00.000Z',
};

describe('RefreshTokenService', () => {
  let service: RefreshTokenService;

  const tokens = { findOneBy: vi.fn(), insert: vi.fn(), delete: vi.fn(), update: vi.fn(), query: vi.fn() };
  const insertBuilder = { insert: vi.fn(), values: vi.fn(), orIgnore: vi.fn(), execute: vi.fn() };
  const revoked = { existsBy: vi.fn(), createQueryBuilder: vi.fn(() => insertBuilder) };

  beforeEach(async () => {
    vi.resetAllMocks(); // also drops mockResolvedValue/mockRejectedValue set by earlier tests
    for (const step of ['insert', 'values', 'orIgnore'] as const) insertBuilder[step].mockReturnValue(insertBuilder);

    const moduleRef = await Test.createTestingModule({
      providers: [
        RefreshTokenService,
        { provide: getRepositoryToken(RefreshToken), useValue: tokens },
        { provide: getRepositoryToken(RevokedTokenFamily), useValue: revoked },
      ],
    }).compile();
    service = moduleRef.get(RefreshTokenService);
  });

  describe('save', () => {
    it('stores Dates, not the ISO strings, with null for absent fields', async () => {
      await expect(service.save(record)).resolves.toBe(true);

      expect(tokens.insert).toHaveBeenCalledWith({
        id: 'hash-1',
        familyId: 'fam-1',
        userId: '5',
        createdAt: new Date(record.createdAt),
        expiresAt: new Date(record.expiresAt),
        familyExpiresAt: new Date(record.familyExpiresAt),
        usedAt: null,
        claims: null,
      });
    });

    it('keeps usedAt and claims when they are sent', async () => {
      await service.save({ ...record, usedAt: '2026-12-15T09:00:00.000Z', claims: { amr: ['pwd'] } });

      expect(tokens.insert).toHaveBeenCalledWith(expect.objectContaining({
        usedAt: new Date('2026-12-15T09:00:00.000Z'),
        claims: { amr: ['pwd'] },
      }));
    });

    it('deletes families past their absolute lifetime', async () => {
      await service.save(record);

      expect(tokens.delete).toHaveBeenCalledWith({ familyExpiresAt: LessThan(new Date(record.createdAt)) });
    });
  });

  describe('markUsed', () => {
    it('is one conditional write on an unused token', async () => {
      tokens.update.mockResolvedValue({ affected: 1 });

      await expect(service.markUsed('hash-1', '2026-12-15T09:00:00.000Z')).resolves.toBe(true);
      expect(tokens.update).toHaveBeenCalledWith(
        { id: 'hash-1', usedAt: IsNull() },
        { usedAt: new Date('2026-12-15T09:00:00.000Z') },
      );
    });

    it('returns false when the token was already used: a reuse', async () => {
      tokens.update.mockResolvedValue({ affected: 0 });

      await expect(service.markUsed('hash-1', '2026-12-15T09:00:00.000Z')).resolves.toBe(false);
    });
  });

  describe('revocation', () => {
    it('revokes a family idempotently (INSERT IGNORE)', async () => {
      await expect(service.revokeFamily('fam-1')).resolves.toBe(true);

      expect(insertBuilder.values).toHaveBeenCalledWith({ familyId: 'fam-1' });
      expect(insertBuilder.orIgnore).toHaveBeenCalled();
      expect(insertBuilder.execute).toHaveBeenCalled();
    });

    it('reports whether a family is revoked', async () => {
      revoked.existsBy.mockResolvedValue(true);

      await expect(service.isFamilyRevoked('fam-1')).resolves.toBe(true);
      expect(revoked.existsBy).toHaveBeenCalledWith({ familyId: 'fam-1' });
    });

    it('revokes every family of a user in one statement', async () => {
      await expect(service.revokeUser('5')).resolves.toBe(true);

      const [sql, params] = tokens.query.mock.calls[0];
      expect(sql).toMatch(/INSERT IGNORE INTO revoked_token_families .* FROM refresh_tokens WHERE userId = \?/);
      expect(params).toEqual(['5']);
    });
  });
});
