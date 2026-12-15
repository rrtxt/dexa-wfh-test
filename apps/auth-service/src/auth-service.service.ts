import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { QueryFailedError, Repository } from 'typeorm';
import { User } from './auth.entity.js';
import { EMPLOYEE_PATTERNS, EMPLOYEE_SERVICE } from '@app/contracts';
import type { AuthUser, ChangePasswordPayload, CreateCredentials, CreateEmployee, EmployeeDto, LoginInput, Page, UpdateCredentials } from '@app/contracts';
import { InjectRepository } from '@nestjs/typeorm';
import { PasswordHasher } from '@nestjs/authentication';
import { ConfigService } from '@nestjs/config';
import { ClientProxy, RpcException } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { setTimeout as sleep } from 'node:timers/promises';
import { RefreshTokenService } from './refresh-token.service.js';

const isDuplicate = (e: unknown) =>
  e instanceof QueryFailedError && (e as any).driverError?.code === 'ER_DUP_ENTRY';

const toAuthUser = ({ id, employeeId, email, role, mustChangePassword }: User): AuthUser =>
  ({ id, employeeId, email, role, mustChangePassword });

@Injectable()
export class AuthServiceService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AuthServiceService.name)

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly hasher: PasswordHasher,
    private readonly config: ConfigService,
    @Inject(EMPLOYEE_SERVICE) private readonly employees: ClientProxy,
    private readonly refreshTokens: RefreshTokenService,
  ) { }

  async verify_credentials({ email, password }: LoginInput): Promise<AuthUser | null> {
    const found = await this.users.findOne({
      where: { email },
      select: { id: true, employeeId: true, email: true, role: true, isActive: true, mustChangePassword: true, passwordHash: true }
    })

    const valid = await this.hasher.verify(password, found?.passwordHash)
    if (!valid || !found || !found.isActive) return null;
    return toAuthUser(found)
  }

  async find_user(id: number): Promise<AuthUser | null> {
    const user = await this.users.findOneBy({ id, isActive: true })
    return user ? toAuthUser(user) : null
  }

  async create_credentials(data: CreateCredentials): Promise<AuthUser> {
    try {
      const passwordHash = await this.hasher.hash(data.password);
      const user = await this.users.save(this.users.create({ ...data, passwordHash }));
      return toAuthUser(user);
    } catch (e) {
      if (isDuplicate(e)) throw new RpcException({ statusCode: 409, message: 'Email or employee already has an account' });
      throw e;
    }
  }

  async update_by_employee(employeeId: number, changes: UpdateCredentials) {
    try {
      await this.users.update({ employeeId }, changes);
    } catch (e) {
      if (isDuplicate(e)) throw new RpcException({ statusCode: 409, message: 'Email already has an account' });
      throw e;
    }
    // A deactivated employee's refresh tokens stop working at once.
    if (changes.isActive === false) {
      const user = await this.users.findOneBy({ employeeId });
      if (user) await this.refreshTokens.revokeUser(String(user.id));
    }
    return { ok: true };
  }

  async change_password({ userId, currentPassword, newPassword }: ChangePasswordPayload) {
    const found = await this.users.findOne({
      where: { id: userId, isActive: true },
      select: { id: true, passwordHash: true },
    });
    const valid = await this.hasher.verify(currentPassword, found?.passwordHash);
    if (!valid || !found) throw new RpcException({ statusCode: 400, message: 'Current password is incorrect' });

    const passwordHash = await this.hasher.hash(newPassword);
    await this.users.update({ id: userId }, { passwordHash, mustChangePassword: false });
    // Signs out every other device; the caller's access token stays valid until it expires.
    await this.refreshTokens.revokeUser(String(userId));
    return { ok: true };
  }

  async onApplicationBootstrap() {
    const email = this.config.get<string>('SEED_ADMIN_EMAIL')
    const password = this.config.get<string>('SEED_ADMIN_PASSWORD')
    if (!email || !password) return
    if (!(await this.users.existsBy({ email }))) {
      await this.create_credentials({ email, password, role: 'ADMIN', employeeId: null })
      this.logger.log(`Seeded Admin ${email}`)
    }
    // Not awaited: employee-service may start after us, and logging in must not wait for it.
    void this.link_admin_employee(email).catch((e) =>
      this.logger.error(`Could not create an employee record for admin ${email}; retried on next start`, e))
  }

  private async link_admin_employee(email: string) {
    const admin = await this.users.findOneBy({ email, role: 'ADMIN' })
    if (!admin || admin.employeeId) return

    const data: CreateEmployee = {
      nip: this.config.get<string>('SEED_ADMIN_NIP') ?? 'ADMIN001',
      fullname: this.config.get<string>('SEED_ADMIN_NAME') ?? 'HR Admin',
      email,
      position: this.config.get<string>('SEED_ADMIN_POSITION') ?? 'HR Admin',
      department: this.config.get<string>('SEED_ADMIN_DEPARTMENT') ?? 'Human Resources',
    }
    const employee = await this.retry(() => this.find_or_create_employee(data))
    await this.users.update({ id: admin.id }, { employeeId: employee.id })
    this.logger.log(`Linked Admin ${email} to employee ${employee.id}`)
  }

  // An earlier start may have created the employee but failed before linking it.
  private async find_or_create_employee(data: CreateEmployee): Promise<EmployeeDto> {
    try {
      return await this.rpc<EmployeeDto>(EMPLOYEE_PATTERNS.CREATE, data)
    } catch (e: any) {
      if (e?.statusCode !== 409) throw e
      const page = await this.rpc<Page<EmployeeDto>>(EMPLOYEE_PATTERNS.FIND_ALL, { search: data.email, page: 1, limit: 10 })
      const existing = page.items.find((x) => x.email === data.email)
      if (!existing) throw Object.assign(new Error(`NIP ${data.nip} is already used by another employee`), { statusCode: 409 })
      return existing
    }
  }

  private rpc<T>(pattern: string, data: unknown) {
    return firstValueFrom(this.employees.send<T>(pattern, data).pipe(timeout(5000)))
  }

  // Retries only while employee-service is unreachable; a rejected request fails at once.
  private async retry<T>(fn: () => Promise<T>, attempts = 30, delayMs = 2000): Promise<T> {
    for (let i = 1; ; i++) {
      try {
        return await fn()
      } catch (e: any) {
        if (typeof e?.statusCode === 'number' || i >= attempts) throw e
        await sleep(delayMs)
      }
    }
  }
}
