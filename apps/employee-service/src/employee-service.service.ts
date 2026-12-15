import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Employee } from './employee.entity.js';
import { In, Like, Repository, QueryFailedError } from 'typeorm';
import { CreateEmployee, ListEmployeeQuery, UpdateEmployee } from '@app/contracts';
import { RpcException } from '@nestjs/microservices';

const isDuplicate = (e: unknown) => e instanceof QueryFailedError && (e as any).driverError?.code === 'ER_DUP_ENTRY';

@Injectable()
export class EmployeeServiceService {
  constructor(@InjectRepository(Employee) private readonly employees: Repository<Employee>) { }

  async create(data: CreateEmployee) {
    try {
      return await this.employees.save(this.employees.create(data));
    } catch (e) {
      if (isDuplicate(e)) {
        throw new RpcException({ statusCode: 409, message: 'NIP or email already exists' });
      }
      throw e;
    }
  }

  async find_all({ page, limit, search }: ListEmployeeQuery) {
    const where = search ? [
      {
        fullname: Like(`%${search}%`)
      },
      {
        nip: Like(`%${search}%`)
      },
      {
        email: Like(`%${search}%`)
      },
    ] : {}

    const [items, total] = await this.employees.findAndCount({
      where, order: { id: "DESC" }, skip: (page - 1) * limit, take: limit
    });

    return { items, total, page, limit };
  }

  async find_one(id: number) {
    const employee = await this.employees.findOneBy({ id })
    if (!employee) throw new RpcException({ statusCode: 404, message: 'Employee not found' })
    return employee;
  }

  find_by_ids(ids: number[]) {
    if (!ids.length) return [];
    return this.employees.find({
      where: { id: In(ids) },
      select: { id: true, nip: true, fullname: true, department: true },
    });
  }

  async update(id: number, changes: UpdateEmployee) {
    try {
      const result = await this.employees.update({ id }, changes);
      if (!result.affected) throw new RpcException({ statusCode: 404, message: 'Employee not found' });
    } catch (e) {
      if (isDuplicate(e)) throw new RpcException({ statusCode: 409, message: 'NIP or email already exists' });
      throw e;
    }
    return this.find_one(id);
  }

  async deactivate(id: number) {
    const result = await this.employees.update({ id }, { isActive: false })
    if (!result.affected) throw new RpcException({ statusCode: 404, message: 'Employee not found' })

    return { message: 'Employee deactivate successfully' }
  }

  // Hard delete, only used by the gateway to roll back a create whose login account failed.
  async remove(id: number) {
    await this.employees.delete({ id })
    return { ok: true }
  }
}
