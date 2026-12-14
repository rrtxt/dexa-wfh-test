import { createEmployeeSchema, EMPLOYEE_PATTERNS, EMPLOYEE_SERVICE, listEmployeeSchema } from "@app/contracts";
import type { CreateEmployee, ListEmployeeQuery } from "@app/contracts";
import { Body, Controller, Get, Inject, Param, Post, Query } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { sendRpc } from "../common/send-rpc.js";
import { z } from "zod/v4";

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
  find_one(@Param('id', {schema: z.coerce.number().int().positive()}) id : number) {
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.FIND_ONE, { id })
  }
}
