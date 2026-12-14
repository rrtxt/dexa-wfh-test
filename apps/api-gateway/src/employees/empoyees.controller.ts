import { createEmployeeSchema, EMPLOYEE_PATTERNS, EMPLOYEE_SERVICE } from "@app/contracts";
import type { CreateEmployee } from "@app/contracts";
import { Body, Controller, Inject, Post } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { sendRpc } from "../common/send-rpc.js";

@Controller('employees')
export class EmployeesController {
  constructor(@Inject(EMPLOYEE_SERVICE) private readonly employees: ClientProxy) { }

  @Post()
  create(@Body({ schema: createEmployeeSchema }) body: CreateEmployee) {
    return sendRpc(this.employees, EMPLOYEE_PATTERNS.CREATE, body);
  }
}
