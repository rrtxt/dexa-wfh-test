import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RpcException } from '@nestjs/microservices';
import { In, Like, QueryFailedError } from 'typeorm';
import type { CreateEmployee } from '@app/contracts';
import { EmployeeServiceService } from './employee-service.service.js';
import { Employee } from './employee.entity.js';

const input: CreateEmployee = {
  nip: 'EMP001',
  fullname: 'Budi Santoso',
  email: 'budi@corp.com',
  position: 'Engineer',
  department: 'IT',
};

const employee = { id: 1, ...input, phone: null, isActive: true } as Employee;

/** What mysql2 throws, wrapped by TypeORM, when a unique index rejects a row. */
const duplicateError = () =>
  new QueryFailedError('INSERT ...', [], Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' }));

/** The `{ statusCode, message }` an RpcException carries to the gateway. */
async function rpcError(promise: Promise<unknown>) {
  const error = await promise.then(() => undefined, (e: unknown) => e);
  expect(error).toBeInstanceOf(RpcException);
  return (error as RpcException).getError();
}

describe('EmployeeServiceService', () => {
  let service: EmployeeServiceService;
  const repo = {
    create: vi.fn((data: Partial<Employee>) => data),
    save: vi.fn(),
    findAndCount: vi.fn(),
    findOneBy: vi.fn(),
    find: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks(); // also drops mockResolvedValue/mockRejectedValue set by earlier tests
    const moduleRef = await Test.createTestingModule({
      providers: [EmployeeServiceService, { provide: getRepositoryToken(Employee), useValue: repo }],
    }).compile();
    service = moduleRef.get(EmployeeServiceService);
  });

  describe('create', () => {
    it('saves and returns the new employee', async () => {
      repo.save.mockResolvedValue(employee);

      await expect(service.create(input)).resolves.toEqual(employee);
      expect(repo.save).toHaveBeenCalledWith(input);
    });

    it('answers 409 when the NIP or email is taken', async () => {
      repo.save.mockRejectedValue(duplicateError());

      expect(await rpcError(service.create(input))).toMatchObject({ statusCode: 409 });
    });

    it('rethrows other database errors', async () => {
      const error = new Error('connection lost');
      repo.save.mockRejectedValue(error);

      await expect(service.create(input)).rejects.toBe(error);
    });
  });

  describe('find_all', () => {
    it('pages without a filter, newest first', async () => {
      repo.findAndCount.mockResolvedValue([[employee], 21]);

      const result = await service.find_all({ page: 3, limit: 10 });

      expect(repo.findAndCount).toHaveBeenCalledWith({ where: {}, order: { id: 'DESC' }, skip: 20, take: 10 });
      expect(result).toEqual({ items: [employee], total: 21, page: 3, limit: 10 });
    });

    it('searches name, NIP and email', async () => {
      repo.findAndCount.mockResolvedValue([[], 0]);

      await service.find_all({ page: 1, limit: 10, search: 'budi' });

      expect(repo.findAndCount).toHaveBeenCalledWith(expect.objectContaining({
        where: [{ fullname: Like('%budi%') }, { nip: Like('%budi%') }, { email: Like('%budi%') }],
        skip: 0,
      }));
    });
  });

  describe('find_one', () => {
    it('returns the employee', async () => {
      repo.findOneBy.mockResolvedValue(employee);

      await expect(service.find_one(1)).resolves.toEqual(employee);
      expect(repo.findOneBy).toHaveBeenCalledWith({ id: 1 });
    });

    it('answers 404 for an unknown id', async () => {
      repo.findOneBy.mockResolvedValue(null);

      expect(await rpcError(service.find_one(99))).toMatchObject({ statusCode: 404 });
    });
  });

  describe('find_by_ids', () => {
    it('skips the query for an empty list', async () => {
      expect(await service.find_by_ids([])).toEqual([]);
      expect(repo.find).not.toHaveBeenCalled();
    });

    it('loads only the fields the attendance list shows', async () => {
      repo.find.mockResolvedValue([employee]);

      await service.find_by_ids([1, 2]);

      expect(repo.find).toHaveBeenCalledWith({
        where: { id: In([1, 2]) },
        select: { id: true, nip: true, fullname: true, department: true },
      });
    });
  });

  describe('update', () => {
    it('updates in one statement and returns the fresh row', async () => {
      repo.update.mockResolvedValue({ affected: 1 });
      repo.findOneBy.mockResolvedValue({ id: 1, ...input, position: 'Lead' });

      const result = await service.update(1, { position: 'Lead' });

      expect(repo.update).toHaveBeenCalledWith({ id: 1 }, { position: 'Lead' });
      expect(repo.save).not.toHaveBeenCalled();
      expect(result.position).toBe('Lead');
    });

    it('answers 404 when no row matched', async () => {
      repo.update.mockResolvedValue({ affected: 0 });

      expect(await rpcError(service.update(99, { position: 'Lead' }))).toMatchObject({ statusCode: 404 });
      expect(repo.findOneBy).not.toHaveBeenCalled();
    });

    it('answers 409 when the new NIP or email is taken', async () => {
      repo.update.mockRejectedValue(duplicateError());

      expect(await rpcError(service.update(1, { email: 'taken@corp.com' }))).toMatchObject({ statusCode: 409 });
    });
  });

  describe('deactivate', () => {
    it('sets isActive to false and keeps the row', async () => {
      repo.update.mockResolvedValue({ affected: 1 });

      await service.deactivate(1);

      expect(repo.update).toHaveBeenCalledWith({ id: 1 }, { isActive: false });
      expect(repo.delete).not.toHaveBeenCalled();
    });

    it('answers 404 for an unknown id', async () => {
      repo.update.mockResolvedValue({ affected: 0 });

      expect(await rpcError(service.deactivate(99))).toMatchObject({ statusCode: 404 });
    });
  });

  describe('remove', () => {
    it('hard-deletes the row (rollback of a failed create)', async () => {
      repo.delete.mockResolvedValue({ affected: 1 });

      await expect(service.remove(1)).resolves.toEqual({ ok: true });
      expect(repo.delete).toHaveBeenCalledWith({ id: 1 });
    });
  });
});
