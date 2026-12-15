import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { RpcException } from '@nestjs/microservices';
import { Between, LessThanOrEqual, MoreThanOrEqual, QueryFailedError } from 'typeorm';
import { AttendanceServiceService } from './attendance-service.service.js';
import { Attendance } from './attendance.entity.js';

const duplicateError = () =>
  new QueryFailedError('INSERT ...', [], Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' }));

async function rpcError(promise: Promise<unknown>) {
  const error = await promise.then(() => undefined, (e: unknown) => e);
  expect(error).toBeInstanceOf(RpcException);
  return (error as RpcException).getError();
}

describe('AttendanceServiceService', () => {
  let service: AttendanceServiceService;
  let env: Record<string, string>;

  const repo = {
    create: vi.fn(),
    save: vi.fn(),
    findAndCount: vi.fn(),
  };

  /** Checks in at a fixed server time and returns the row the service saved. */
  async function checkInAt(iso: string) {
    vi.setSystemTime(new Date(iso));
    await service.create({ employeeId: 12, photoKey: 'attendances/12/photo.jpg' });
    return repo.save.mock.calls[0][0] as Attendance;
  }

  beforeEach(async () => {
    vi.resetAllMocks(); // also drops mockResolvedValue/mockRejectedValue set by earlier tests
    repo.create.mockImplementation((data: Partial<Attendance>) => data);
    repo.save.mockImplementation(async (row: Partial<Attendance>) => ({ id: 1, ...row }));
    env = {};
    // Only the clock is faked: Nest's own timers keep working.
    vi.useFakeTimers({ toFake: ['Date'] });

    const moduleRef = await Test.createTestingModule({
      providers: [
        AttendanceServiceService,
        { provide: getRepositoryToken(Attendance), useValue: repo },
        { provide: ConfigService, useValue: { get: (key: string, fallback?: string) => env[key] ?? fallback } },
      ],
    }).compile();
    service = moduleRef.get(AttendanceServiceService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('create', () => {
    it('records the server time, not one sent by the client', async () => {
      const row = await checkInAt('2026-12-15T02:00:00.000Z');

      expect(row).toEqual({
        employeeId: 12,
        photoKey: 'attendances/12/photo.jpg',
        attendAt: new Date('2026-12-15T02:00:00.000Z'),
        workDate: '2026-12-15',
      });
    });

    it('counts the working day in Jakarta time by default', async () => {
      // 01:30 on the 15th in Jakarta (UTC+7) is still the 14th in UTC.
      expect((await checkInAt('2026-12-14T18:30:00.000Z')).workDate).toBe('2026-12-15');
    });

    it('keeps a late-evening check-in on the same day', async () => {
      // 23:59 on the 14th in Jakarta.
      expect((await checkInAt('2026-12-14T16:59:00.000Z')).workDate).toBe('2026-12-14');
    });

    it('uses APP_TIMEZONE when it is set', async () => {
      env.APP_TIMEZONE = 'UTC';

      expect((await checkInAt('2026-12-14T18:30:00.000Z')).workDate).toBe('2026-12-14');
    });

    it('returns the saved attendance', async () => {
      vi.setSystemTime(new Date('2026-12-15T02:00:00.000Z'));

      await expect(service.create({ employeeId: 12, photoKey: 'k' })).resolves.toMatchObject({ id: 1, employeeId: 12 });
    });

    it('answers 409 on a second check-in the same day', async () => {
      repo.save.mockRejectedValue(duplicateError());

      expect(await rpcError(service.create({ employeeId: 12, photoKey: 'k' })))
        .toEqual({ statusCode: 409, message: 'You have already checked in today' });
    });

    it('rethrows other database errors', async () => {
      const error = new Error('connection lost');
      repo.save.mockRejectedValue(error);

      await expect(service.create({ employeeId: 12, photoKey: 'k' })).rejects.toBe(error);
    });
  });

  describe('find_all', () => {
    beforeEach(() => {
      repo.findAndCount.mockResolvedValue([[], 0]);
    });

    const whereOf = () => repo.findAndCount.mock.calls[0][0].where;

    it('lists everything newest first, paged', async () => {
      repo.findAndCount.mockResolvedValue([[{ id: 9 }], 31]);

      const result = await service.find_all({ page: 4, limit: 10 });

      expect(repo.findAndCount).toHaveBeenCalledWith({ where: {}, order: { attendAt: 'DESC' }, skip: 30, take: 10 });
      expect(result).toEqual({ items: [{ id: 9 }], total: 31, page: 4, limit: 10 });
    });

    it('filters by employee (an employee\'s own history)', async () => {
      await service.find_all({ employeeId: 12, page: 1, limit: 10 });

      expect(whereOf()).toEqual({ employeeId: 12 });
    });

    it('filters a date range on the working day, both ends included', async () => {
      await service.find_all({ from: '2026-12-01', to: '2026-12-15', page: 1, limit: 10 });

      expect(whereOf()).toEqual({ workDate: Between('2026-12-01', '2026-12-15') });
    });

    it('filters from a date only', async () => {
      await service.find_all({ from: '2026-12-01', page: 1, limit: 10 });

      expect(whereOf()).toEqual({ workDate: MoreThanOrEqual('2026-12-01') });
    });

    it('filters up to a date only', async () => {
      await service.find_all({ to: '2026-12-15', page: 1, limit: 10 });

      expect(whereOf()).toEqual({ workDate: LessThanOrEqual('2026-12-15') });
    });

    it('combines employee and dates', async () => {
      await service.find_all({ employeeId: 12, from: '2026-12-01', to: '2026-12-15', page: 1, limit: 10 });

      expect(whereOf()).toEqual({ employeeId: 12, workDate: Between('2026-12-01', '2026-12-15') });
    });
  });
});
