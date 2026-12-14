import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Employee } from './employee.entity.js';
import { Repository, QueryFailedError } from 'typeorm';
import '@app/contracts'
import { CreateEmployee } from '@app/contracts';
import { RpcException } from '@nestjs/microservices';

const isDuplicate = (e: unknown) => e instanceof QueryFailedError && (e as any).driverError?.code === 'ER_DUP_ENTRY';

@Injectable()
export class EmployeeServiceService {
  constructor(@InjectRepository(Employee) private readonly employees: Repository<Employee>){}

  async create(data: CreateEmployee) {
    try {
      return await this.employees.save(this.employees.create(data));
    } catch (e) {
      if (isDuplicate(e)) {
        console.log("ERROR: ==== ", e)
        throw new RpcException({ statusCode: 409, message: 'NIP or email alrady exists' });
      }
        throw e;
    }
  }
}
