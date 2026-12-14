import { createEmployeeSchema, EMPLOYEE_PATTERNS, EMPLOYEE_SERVICE, listEmployeeSchema, updateEmployeeSchema } from "@app/contracts";
import type { CreateEmployee, ListEmployeeQuery, UpdateEmployee } from "@app/contracts";
import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, Query } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { sendRpc } from "../common/send-rpc.js";
import { z } from "zod/v4";
import { Can } from "@nestjs/authorization";
import { RolePolicy } from "../auth/role.policy.js";

const idParam = z.coerce.number().int().positive()

@Can(RolePolicy, 'AdminOnly')
@Controller('employees')
export class EmployeesController {
  constructor(@Inject(EMPLOYEE_SERVICE) private readonly employees: ClientProxy) { }

  @Post()
  create(@Body({ schema: createEmployeeSchema }) body: CreateEmployee) {
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.CREATE, body);
  }

  @Get()
  find_all(@Query({ schema: listEmployeeSchema }) query: ListEmployeeQuery) {
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.FIND_ALL, query)
  }

  @Get(':id')
  find_one(@Param('id', {schema: idParam}) id : number) {
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.FIND_ONE, { id })
  }

  @Patch(':id')
  update(@Param('id', {schema: idParam}) id: number, @Body({schema: updateEmployeeSchema}) changes: UpdateEmployee) {
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.UPDATE, { id, changes })
  }

  @Delete(':id')
  delete(@Param('id', { schema: idParam }) id: number) {
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.DELETE, { id });
  }
}
