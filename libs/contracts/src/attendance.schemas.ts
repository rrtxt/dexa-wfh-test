import { z } from 'zod'
import { dateTimeString, pageOf } from './common.schemas.js'

export interface CreateAttendance { employeeId: number, photoKey: string }

export const attendanceRecordSchema = z.object({
  id: z.number().int(),
  employeeId: z.number().int(),
  workDate: z.string().meta({ format: 'date', description: 'Working day in the app timezone', example: '2026-12-15' }),
  attendAt: dateTimeString.meta({ description: 'Server time of the check-in (UTC)' }),
  photoKey: z.string(),
  createdAt: dateTimeString,
})
export type AttendanceRecord = z.infer<typeof attendanceRecordSchema>

export const attendanceSchema = attendanceRecordSchema.extend({
  photoUrl: z.string().meta({ format: 'uri', description: 'Signed link to the photo, valid for 15 minutes' }),
}).meta({ id: 'Attendance' })

export const employeeSummarySchema = z.object({
  id: z.number().int(),
  nip: z.string(),
  fullname: z.string(),
  department: z.string(),
}).meta({ id: 'EmployeeSummary' })
export type EmployeeSummary = z.infer<typeof employeeSummarySchema>

export const attendanceWithEmployeeSchema = attendanceSchema.extend({
  employee: employeeSummarySchema.nullable(),
}).meta({ id: 'AttendanceWithEmployee' })

export const attendancePageSchema = pageOf(attendanceSchema, 'AttendancePage')
export const attendanceWithEmployeePageSchema = pageOf(attendanceWithEmployeeSchema, 'AttendanceWithEmployeePage')

export const listAttendanceSchema = z.object({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  employeeId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
export type ListAttendanceQuery = z.infer<typeof listAttendanceSchema>;
