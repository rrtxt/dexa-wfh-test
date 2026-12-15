import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';
import { PasswordHasher } from '@nestjs/authentication';
import { QueryFailedError } from 'typeorm';
import { of, throwError } from 'rxjs';
import { EMPLOYEE_PATTERNS, EMPLOYEE_SERVICE } from '@app/contracts';
import { AuthServiceService } from './auth-service.service.js';
import { RefreshTokenService } from './refresh-token.service.js';
import { User } from './auth.entity.js';

// The admin-link retry waits 2s between attempts: make the wait instant.
vi.mock('node:timers/promises', () => ({ setTimeout: vi.fn(async () => undefined) }));

// The real hasher at its lowest cost: ~1ms a hash instead of ~0.3s, same algorithm.
const hasher = new PasswordHasher({ logN: 10 });

const duplicateError = () =>
  new QueryFailedError('INSERT ...', [], Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' }));

/** What the TCP client gets when employee-service throws an RpcException. */
const rpcFailure = (statusCode: number) => throwError(() => ({ statusCode, message: 'refused' }));
const unreachable = () => throwError(() => Object.assign(new Error('connect ECONNREFUSED'), { code: 'ECONNREFUSED' }));

async function rpcError(promise: Promise<unknown>) {
  const error = await promise.then(() => undefined, (e: unknown) => e);
  expect(error).toBeInstanceOf(RpcException);
  return (error as RpcException).getError();
}

describe('AuthServiceService', () => {
  let service: AuthServiceService;
  let budi: Pick<User, keyof User>; // a plain row object, not an entity instance
  let env: Record<string, string | undefined>;

  const users = {
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    existsBy: vi.fn(),
    create: vi.fn((data: Partial<User>) => data),
    save: vi.fn(),
    update: vi.fn(),
  };
  const refreshTokens = { revokeUser: vi.fn() };
  const employees = { send: vi.fn() };

  beforeAll(async () => {
    budi = {
      id: 5, employeeId: 12, email: 'budi@corp.com', role: 'EMPLOYEE', isActive: true, mustChangePassword: false,
      passwordHash: await hasher.hash('Secret123'), createdAt: new Date(), updatedAt: new Date(),
    };
  });

  beforeEach(async () => {
    vi.resetAllMocks(); // also drops mockResolvedValue/mockRejectedValue set by earlier tests
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    env = {};

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthServiceService,
        { provide: getRepositoryToken(User), useValue: users },
        { provide: PasswordHasher, useValue: hasher },
        { provide: ConfigService, useValue: { get: (key: string) => env[key] } },
        { provide: EMPLOYEE_SERVICE, useValue: employees },
        { provide: RefreshTokenService, useValue: refreshTokens },
      ],
    }).compile();
    service = moduleRef.get(AuthServiceService);
  });

  describe('verify_credentials', () => {
    it('returns the user, without the hash, for the right password', async () => {
      users.findOne.mockResolvedValue(budi);

      const user = await service.verify_credentials({ email: budi.email, password: 'Secret123' });

      expect(user).toEqual({ id: 5, employeeId: 12, email: 'budi@corp.com', role: 'EMPLOYEE', mustChangePassword: false });
      // passwordHash is `select: false` on the entity: the query must ask for it.
      expect(users.findOne).toHaveBeenCalledWith(expect.objectContaining({
        where: { email: budi.email },
        select: expect.objectContaining({ passwordHash: true, isActive: true }),
      }));
    });

    it('returns null for a wrong password', async () => {
      users.findOne.mockResolvedValue(budi);

      await expect(service.verify_credentials({ email: budi.email, password: 'wrong' })).resolves.toBeNull();
    });

    it('still checks a hash for an unknown email, so timing does not reveal which emails exist', async () => {
      users.findOne.mockResolvedValue(null);
      const verify = vi.spyOn(hasher, 'verify');

      await expect(service.verify_credentials({ email: 'nobody@corp.com', password: 'Secret123' })).resolves.toBeNull();
      expect(verify).toHaveBeenCalledWith('Secret123', undefined);
    });

    it('returns null for an inactive account, even with the right password', async () => {
      users.findOne.mockResolvedValue({ ...budi, isActive: false });

      await expect(service.verify_credentials({ email: budi.email, password: 'Secret123' })).resolves.toBeNull();
    });
  });

  describe('find_user', () => {
    it('loads active users only', async () => {
      users.findOneBy.mockResolvedValue(budi);

      await expect(service.find_user(5)).resolves.toMatchObject({ id: 5, role: 'EMPLOYEE' });
      expect(users.findOneBy).toHaveBeenCalledWith({ id: 5, isActive: true });
    });

    it('returns null when there is no such active user', async () => {
      users.findOneBy.mockResolvedValue(null);

      await expect(service.find_user(5)).resolves.toBeNull();
    });
  });

  describe('create_credentials', () => {
    const data = { employeeId: 12, email: 'budi@corp.com', password: 'Secret123', role: 'EMPLOYEE' as const };

    it('stores a hash of the password and returns the user without it', async () => {
      users.save.mockImplementation(async (u: Partial<User>) => ({ ...u, id: 5, isActive: true, mustChangePassword: false }));

      const user = await service.create_credentials(data);

      const saved = users.save.mock.calls[0][0] as User;
      expect(saved.passwordHash).not.toBe('Secret123');
      await expect(hasher.verify('Secret123', saved.passwordHash)).resolves.toBe(true);
      expect(user).toEqual({ id: 5, employeeId: 12, email: 'budi@corp.com', role: 'EMPLOYEE', mustChangePassword: false });
    });

    it('answers 409 when the email or employee already has an account', async () => {
      users.save.mockRejectedValue(duplicateError());

      expect(await rpcError(service.create_credentials(data))).toMatchObject({ statusCode: 409 });
    });
  });

  describe('update_by_employee', () => {
    it('updates the login of that employee', async () => {
      users.update.mockResolvedValue({ affected: 1 });

      await expect(service.update_by_employee(12, { email: 'new@corp.com' })).resolves.toEqual({ ok: true });
      expect(users.update).toHaveBeenCalledWith({ employeeId: 12 }, { email: 'new@corp.com' });
      expect(refreshTokens.revokeUser).not.toHaveBeenCalled();
    });

    it('signs a deactivated employee out of every device', async () => {
      users.update.mockResolvedValue({ affected: 1 });
      users.findOneBy.mockResolvedValue(budi);

      await service.update_by_employee(12, { isActive: false });

      expect(users.findOneBy).toHaveBeenCalledWith({ employeeId: 12 });
      expect(refreshTokens.revokeUser).toHaveBeenCalledWith('5');
    });

    it('does nothing more when the employee has no login', async () => {
      users.update.mockResolvedValue({ affected: 0 });
      users.findOneBy.mockResolvedValue(null);

      await expect(service.update_by_employee(99, { isActive: false })).resolves.toEqual({ ok: true });
      expect(refreshTokens.revokeUser).not.toHaveBeenCalled();
    });

    it('answers 409 when the new email belongs to another account', async () => {
      users.update.mockRejectedValue(duplicateError());

      expect(await rpcError(service.update_by_employee(12, { email: 'hr@corp.com' }))).toMatchObject({ statusCode: 409 });
    });
  });

  describe('change_password', () => {
    it('stores the new hash, clears mustChangePassword and signs out other devices', async () => {
      users.findOne.mockResolvedValue(budi);

      await expect(service.change_password({ userId: 5, currentPassword: 'Secret123', newPassword: 'NewSecret456' }))
        .resolves.toEqual({ ok: true });

      const [where, changes] = users.update.mock.calls[0];
      expect(where).toEqual({ id: 5 });
      expect(changes.mustChangePassword).toBe(false);
      await expect(hasher.verify('NewSecret456', changes.passwordHash)).resolves.toBe(true);
      expect(refreshTokens.revokeUser).toHaveBeenCalledWith('5');
    });

    it('answers 400 for a wrong current password and changes nothing', async () => {
      users.findOne.mockResolvedValue(budi);

      expect(await rpcError(service.change_password({ userId: 5, currentPassword: 'wrong', newPassword: 'NewSecret456' })))
        .toMatchObject({ statusCode: 400 });
      expect(users.update).not.toHaveBeenCalled();
      expect(refreshTokens.revokeUser).not.toHaveBeenCalled();
    });

    it('answers 400 for an inactive or unknown user', async () => {
      users.findOne.mockResolvedValue(null);

      expect(await rpcError(service.change_password({ userId: 5, currentPassword: 'Secret123', newPassword: 'NewSecret456' })))
        .toMatchObject({ statusCode: 400 });
      expect(users.findOne).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 5, isActive: true } }));
    });
  });

  describe('admin seed (onApplicationBootstrap)', () => {
    beforeEach(() => {
      env = { SEED_ADMIN_EMAIL: 'hr@corp.com', SEED_ADMIN_PASSWORD: 'ChangeMe123!' };
      // The link to an employee record runs in the background; these tests cover the seed itself.
      users.findOneBy.mockResolvedValue({ id: 1, email: 'hr@corp.com', role: 'ADMIN', employeeId: 3 });
    });

    it('does nothing without SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD', async () => {
      env = {};

      await service.onApplicationBootstrap();

      expect(users.existsBy).not.toHaveBeenCalled();
      expect(users.save).not.toHaveBeenCalled();
    });

    it('creates the admin account on first start', async () => {
      users.existsBy.mockResolvedValue(false);
      users.save.mockImplementation(async (u: Partial<User>) => ({ ...u, id: 1 }));

      await service.onApplicationBootstrap();

      expect(users.save).toHaveBeenCalledWith(expect.objectContaining({ email: 'hr@corp.com', role: 'ADMIN', employeeId: null }));
    });

    it('leaves an existing admin alone', async () => {
      users.existsBy.mockResolvedValue(true);

      await service.onApplicationBootstrap();

      expect(users.save).not.toHaveBeenCalled();
    });
  });

  // The background half of the seed, called directly so each test can await it.
  describe('linking the admin to an employee record', () => {
    const link = (email = 'hr@corp.com') => (service as any).link_admin_employee(email) as Promise<void>;
    const admin = { id: 1, email: 'hr@corp.com', role: 'ADMIN', employeeId: null };

    it('skips an admin that is already linked', async () => {
      users.findOneBy.mockResolvedValue({ ...admin, employeeId: 3 });

      await link();

      expect(employees.send).not.toHaveBeenCalled();
    });

    it('creates the employee record and links it', async () => {
      users.findOneBy.mockResolvedValue(admin);
      employees.send.mockReturnValue(of({ id: 3, email: 'hr@corp.com' }));

      await link();

      expect(employees.send).toHaveBeenCalledWith(EMPLOYEE_PATTERNS.CREATE, expect.objectContaining({ email: 'hr@corp.com', nip: 'ADMIN001' }));
      expect(users.update).toHaveBeenCalledWith({ id: 1 }, { employeeId: 3 });
    });

    it('reuses the record an earlier start created but did not link', async () => {
      users.findOneBy.mockResolvedValue(admin);
      employees.send.mockImplementation((pattern: string) => pattern === EMPLOYEE_PATTERNS.CREATE
        ? rpcFailure(409)
        : of({ items: [{ id: 7, email: 'other@corp.com' }, { id: 3, email: 'hr@corp.com' }], total: 2, page: 1, limit: 10 }));

      await link();

      expect(users.update).toHaveBeenCalledWith({ id: 1 }, { employeeId: 3 });
    });

    it('retries while employee-service is unreachable', async () => {
      users.findOneBy.mockResolvedValue(admin);
      employees.send
        .mockReturnValueOnce(unreachable())
        .mockReturnValueOnce(unreachable())
        .mockReturnValue(of({ id: 3, email: 'hr@corp.com' }));

      await link();

      expect(employees.send).toHaveBeenCalledTimes(3);
      expect(users.update).toHaveBeenCalledWith({ id: 1 }, { employeeId: 3 });
    });

    it('gives up at once when the NIP belongs to another employee', async () => {
      users.findOneBy.mockResolvedValue(admin);
      employees.send.mockImplementation((pattern: string) => pattern === EMPLOYEE_PATTERNS.CREATE
        ? rpcFailure(409)
        : of({ items: [{ id: 7, email: 'other@corp.com' }], total: 1, page: 1, limit: 10 }));

      await expect(link()).rejects.toMatchObject({ statusCode: 409, message: expect.stringContaining('ADMIN001') });
      expect(employees.send).toHaveBeenCalledTimes(2); // one create + one lookup, no retries
      expect(users.update).not.toHaveBeenCalled();
    });

    it('gives up at once when employee-service refuses the request', async () => {
      users.findOneBy.mockResolvedValue(admin);
      employees.send.mockReturnValue(rpcFailure(400));

      await expect(link()).rejects.toMatchObject({ statusCode: 400 });
      expect(employees.send).toHaveBeenCalledTimes(1);
      expect(users.update).not.toHaveBeenCalled();
    });
  });
});
