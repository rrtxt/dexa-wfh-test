import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('refresh_tokens')
export class RefreshToken {
  @PrimaryColumn({ type: 'varchar', length: 128 }) id: string;
  @Index() @Column({ type: 'varchar', length: 64 }) familyId: string;
  @Index() @Column({ type: 'varchar', length: 64 }) userId: string;
  @Column({ type: 'datetime', precision: 3 }) createdAt: Date;
  @Column({ type: 'datetime', precision: 3 }) expiresAt: Date;
  @Index() @Column({ type: 'datetime', precision: 3 }) familyExpiresAt: Date;
  @Column({ type: 'datetime', precision: 3, nullable: true }) usedAt: Date | null;
  @Column({ type: 'json', nullable: true }) claims: Record<string, any> | null;
}

@Entity('revoked_token_families')
export class RevokedTokenFamily {
  @PrimaryColumn({ type: 'varchar', length: 64 }) familyId: string;
  @Column({ type: 'datetime', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' }) revokedAt: Date;
}
