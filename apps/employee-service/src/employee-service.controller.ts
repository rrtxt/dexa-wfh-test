import { Controller  } from '@nestjs/common';
import { EmployeeServiceService } from './employee-service.service.js';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EMPLOYEE_PATTERNS } from '@app/contracts'
import type { CreateEmployee, ListEmployeeQuery, UpdateEmployee } from '@app/contracts';

@Controller()
export class EmployeeServiceController {
  constructor(private readonly service: EmployeeServiceService) {}

  @MessagePattern(EMPLOYEE_PATTERNS.PING)
  ping() {
    return { service: 'employee', status: 'pong' };
  }

  @MessagePattern(EMPLOYEE_PATTERNS.CREATE)
  create(@Payload() data: CreateEmployee) { return this.service.create(data)}

  @MessagePattern(EMPLOYEE_PATTERNS.FIND_ALL)
  find_all(@Payload() query: ListEmployeeQuery) { return this.service.find_all(query)}

  @MessagePattern(EMPLOYEE_PATTERNS.FIND_ONE)
  find_one(@Payload() { id }: { id: number }) {return this.service.find_one(id)}

  @MessagePattern(EMPLOYEE_PATTERNS.FIND_BY_IDS)
  find_by_ids(@Payload() { ids }: { ids: number[] }) { return this.service.find_by_ids(ids) }

  @MessagePattern(EMPLOYEE_PATTERNS.UPDATE)
  update(@Payload() { id, changes }: { id: number; changes: UpdateEmployee }) {
    return this.service.update(id, changes);
  }

  @MessagePattern(EMPLOYEE_PATTERNS.DELETE)
  delete(@Payload() { id }: { id: number }) {
    return this.service.deactivate(id)
  }

  @MessagePattern(EMPLOYEE_PATTERNS.REMOVE)
  remove(@Payload() { id }: { id: number }) {
    return this.service.remove(id)
  }
}
