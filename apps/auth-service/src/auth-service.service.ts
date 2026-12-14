import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { QueryFailedError } from 'typeorm/browser';
import { User } from './auth.entity.js';
import { AuthUser, CreateCredentials, LoginInput } from '@app/contracts';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm/browser';
import { PasswordHasher } from '@nestjs/authentication';
import { ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';

const isDuplicate = (e: unknown) =>
  e instanceof QueryFailedError && (e as any).driverError?.code === 'ER_DUP_ENTRY';

const toAuthUser = ({ id, employeeId, email, role }: User): AuthUser => ({ id, employeeId, email, role });

@Injectable()
export class AuthServiceService implements OnApplicationBootstrap{
  private readonly logger = new Logger(AuthServiceService.name)

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly hasher: PasswordHasher,
    private readonly config: ConfigService
  ) {}

  async verify_credentials({ email, password }: LoginInput): Promise<AuthUser | null> {
    const found = await this.users.findOne({
      where: { email },
      select: { id: true, employeeId: true, email: true, role: true, isActive: true, passwordHash: true}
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

  async onApplicationBootstrap() {
    const email = this.config.get<string>('SEED_ADMIN_EMAIL')
    const password = this.config.get<string>('SEED_ADMIN_PASSWORD')
    if (!email || !password || (await this.users.existsBy({ email }))) return
    await this.create_credentials({ email, password, role: 'ADMIN', employeeId: null })
    this.logger.log(`Seeded Admin ${email}`)
  }
}
