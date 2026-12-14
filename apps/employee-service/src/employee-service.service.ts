import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Employee } from './employee.entity.js';
import { Repository, QueryFailedError } from 'typeorm';
import '@app/contracts'
import { CreateEmployee, ListEmployeeQuery, UpdateEmployee } from '@app/contracts';
import { RpcException } from '@nestjs/microservices';
import { Like } from 'typeorm/browser';
import { email } from 'zod/mini';

const isDuplicate = (e: unknown) => e instanceof QueryFailedError && (e as any).driverError?.code === 'ER_DUP_ENTRY';

@Injectable()
export class EmployeeServiceService {
  constructor(@InjectRepository(Employee) private readonly employees: Repository<Employee>){}

  async create(data: CreateEmployee) {
    try {
      return await this.employees.save(this.employees.create(data));
    } catch (e) {
      if (isDuplicate(e)) {
        throw new RpcException({ statusCode: 409, message: 'NIP or email alrady exists' });
      }
        throw e;
    }
  }

  async find_all({page, limit, search}: ListEmployeeQuery) {
    const where = search ? [
      {
        fullname: Like(`%${search}%`)
      },
      {
        nip: Like(`%${search}%`)
      },
      {
        email: Like(`%${search}%`)
      }
      ] : {}

    const [items, total] = await this.employees.findAndCount({
      where, order: { id: "DESC" }, skip: (page - 1) * limit, take: limit
    });

    return { items, total, page, limit };
  }

  async find_one(id: number) {
    const employee = await this.employees.findOneBy({ id })
    if (!employee) throw new RpcException({ statusCode: 404, message: 'Employee not found'})
    return employee;
  }

  async update(id: number, changes: UpdateEmployee) {
     try {
       const result = await this.employees.update({ id }, changes);
       if (!result.affected) throw new RpcException({ statusCode: 404, message: 'Employee not found' });
     } catch (e) {
       if (isDuplicate(e)) throw new RpcException({ statusCode: 409, message: 'NIK or email already exists' });
       throw e;
     }
     return this.find_one(id);
   }

  async delete(id: number) {
    const result = await this.employees.update({ id, isActive: true }, { isActive: false, deletedAt: new Date})
    if (!result.affected) throw new RpcException({statusCode: 404, message: 'Employee not found'})

    return {message: 'Employee deleted successfully'}
  }
}
