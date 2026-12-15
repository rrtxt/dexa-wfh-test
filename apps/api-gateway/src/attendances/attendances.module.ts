import { Module } from "@nestjs/common";
import { AttendancesController } from "./attendances.controller.js";

@Module({
  controllers: [AttendancesController]
})
export class AttendancesModule { }
