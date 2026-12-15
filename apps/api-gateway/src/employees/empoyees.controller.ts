import { AUTH_PATTERNS, AUTH_SERVICE, createEmployeeWithAccountSchema, EMPLOYEE_PATTERNS, EMPLOYEE_SERVICE, listEmployeeSchema, updateEmployeeSchema } from "@app/contracts";
import type { CreateEmployeeWithAccount, EmployeeDto, ListEmployeeQuery, UpdateEmployee } from "@app/contracts";
import { Body, Controller, Delete, Get, Inject, Logger, Param, Patch, Post, Query } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { sendRpc } from "../common/send-rpc.js";
import { z } from "zod";
import { Can } from "@nestjs/authorization";
import { randomBytes } from "node:crypto";
import { RolePolicy } from "../auth/role.policy.js";

const idParam = z.coerce.number().int().positive()

@Can(RolePolicy, 'AdminOnly')
@Controller('employees')
export class EmployeesController {
  private readonly logger = new Logger(EmployeesController.name)

  constructor(
    @Inject(EMPLOYEE_SERVICE) private readonly employees: ClientProxy,
    @Inject(AUTH_SERVICE) private readonly auth: ClientProxy,
  ) { }

  @Post()
  async create(@Body({ schema: createEmployeeWithAccountSchema }) body: CreateEmployeeWithAccount) {
    const { password: givenPassword, ...data } = body;
    const password = givenPassword ?? randomBytes(9).toString('base64url');
    const employee = await sendRpc<EmployeeDto>(this.employees, EMPLOYEE_PATTERNS.CREATE, data);
    try {
      await sendRpc(this.auth, AUTH_PATTERNS.CREATE_CREDENTIALS, {
        employeeId: employee.id, email: employee.email, password, role: 'EMPLOYEE', mustChangePassword: true,
      });
    } catch (e) {
      await sendRpc(this.employees, EMPLOYEE_PATTERNS.REMOVE, { id: employee.id })
        .catch((err) => this.logger.error(`Rollback failed for employee ${employee.id}`, err));
      throw e;
    }
    return { employee, credentials: { email: employee.email, password } };
  }

  @Get()
  find_all(@Query({ schema: listEmployeeSchema }) query: ListEmployeeQuery) {
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.FIND_ALL, query)
  }

  @Get(':id')
  find_one(@Param('id', { schema: idParam }) id: number) {
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.FIND_ONE, { id })
  }

  @Patch(':id')
  async update(@Param('id', { schema: idParam }) id: number, @Body({ schema: updateEmployeeSchema }) changes: UpdateEmployee) {
    const employee = await sendRpc<EmployeeDto>(this.employees, EMPLOYEE_PATTERNS.UPDATE, { id, changes });
    if (changes.email !== undefined || changes.isActive !== undefined) {
      await sendRpc(this.auth, AUTH_PATTERNS.UPDATE_BY_EMPLOYEE, {
        employeeId: id, changes: { email: changes.email, isActive: changes.isActive },
      });
    }
    return employee;
  }

  @Delete(':id')
  async delete(@Param('id', { schema: idParam }) id: number) {
    const result = await sendRpc(this.employees, EMPLOYEE_PATTERNS.DELETE, { id });
    await sendRpc(this.auth, AUTH_PATTERNS.UPDATE_BY_EMPLOYEE, { employeeId: id, changes: { isActive: false } });
    return result;
  }
}
