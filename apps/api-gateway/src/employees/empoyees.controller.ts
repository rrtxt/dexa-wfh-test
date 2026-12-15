import { AUTH_PATTERNS, AUTH_SERVICE, createdEmployeeSchema, createEmployeeWithAccountSchema, EMPLOYEE_PATTERNS, EMPLOYEE_SERVICE, employeePageSchema, employeeSchema, listEmployeeSchema, messageSchema, updateEmployeeSchema } from "@app/contracts";
import type { AuthUser, CreateEmployeeWithAccount, EmployeeDto, ListEmployeeQuery, UpdateEmployee } from "@app/contracts";
import { Body, Controller, Delete, ForbiddenException, Get, Inject, Logger, Param, Patch, Post, Query } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { sendRpc } from "../common/send-rpc.js";
import { z } from "zod";
import { Can } from "@nestjs/authorization";
import { randomBytes } from "node:crypto";
import { RolePolicy } from "../auth/role.policy.js";
import { ApiBearerAuth, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { ApiErrors } from "../common/api-errors.decorator.js";
import { CurrentUser } from "@nestjs/authentication";

const idParam = z.coerce.number().int().positive()

@ApiTags('employees')
@ApiBearerAuth()
@ApiErrors(401, 403)
@Controller('employees')
export class EmployeesController {
  private readonly logger = new Logger(EmployeesController.name)

  constructor(
    @Inject(EMPLOYEE_SERVICE) private readonly employees: ClientProxy,
    @Inject(AUTH_SERVICE) private readonly auth: ClientProxy,
  ) { }

  @Post()
  @Can(RolePolicy, 'AdminOnly')
  @ApiOperation({ summary: 'Create an employee and their login', description: 'Leave out `password` to generate one. The response contains the initial credentials once.' })
  @ApiCreatedResponse({ standardSchema: createdEmployeeSchema })
  @ApiErrors(400, 409)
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
  @Can(RolePolicy, 'AdminOnly')
  @ApiOperation({ summary: 'List employees', description: '`search` matches name, NIP or email.' })
  @ApiOkResponse({ standardSchema: employeePageSchema })
  @ApiErrors(400)
  find_all(@Query({ schema: listEmployeeSchema }) query: ListEmployeeQuery) {
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.FIND_ALL, query)
  }

  @Get('me')
  @Can(RolePolicy, 'EmployeeOnly')
  @ApiOperation({ summary: 'Your own employee profile (employee)' })
  @ApiOkResponse({ standardSchema: employeeSchema })
  @ApiErrors(404)
  find_me(@CurrentUser() user: AuthUser) {
    if (!user.employeeId) throw new ForbiddenException('This account is not linked to an employee')
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.FIND_ONE, { id: user.employeeId })
  }

  @Get(':id')
  @Can(RolePolicy, 'AdminOnly')
  @ApiOperation({ summary: 'Get one employee' })
  @ApiOkResponse({ standardSchema: employeeSchema })
  @ApiErrors(400, 404)
  find_one(@Param('id', { schema: idParam }) id: number) {
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.FIND_ONE, { id })
  }

  @Patch(':id')
  @Can(RolePolicy, 'AdminOnly')
  @ApiOperation({ summary: 'Update an employee', description: 'Changing `email` or `isActive` also updates their login.' })
  @ApiOkResponse({ standardSchema: employeeSchema })
  @ApiErrors(400, 404, 409)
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
  @Can(RolePolicy, 'AdminOnly')
  @ApiOperation({ summary: 'Deactivate an employee', description: 'Keeps the record and attendance history; the employee can no longer log in.' })
  @ApiOkResponse({ standardSchema: messageSchema })
  @ApiErrors(400, 404)
  async delete(@Param('id', { schema: idParam }) id: number) {
    const result = await sendRpc(this.employees, EMPLOYEE_PATTERNS.DELETE, { id });
    await sendRpc(this.auth, AUTH_PATTERNS.UPDATE_BY_EMPLOYEE, { employeeId: id, changes: { isActive: false } });
    return result;
  }
}
