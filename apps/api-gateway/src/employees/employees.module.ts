import { Module } from "@nestjs/common";
import { EmployeesController } from "./empoyees.controller.js";

@Module({ controllers: [EmployeesController] })
export class EmployeesModule {}
