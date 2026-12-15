import { z } from 'zod'

export interface CreateAttendance { employeeId: number, photoKey: string }

export interface AttendanceRecord {
  id: number,
  employeeId: number,
  workDate: string,
  attendAt: string,
  photoKey: string
}

export const listAttendanceSchema = z.object({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  employeeId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
export type ListAttendanceQuery = z.infer<typeof listAttendanceSchema>;

export interface Page<T> { items: T[]; total: number; page: number; limit: number }

export interface EmployeeSummary { id: number; nip: string; fullname: string; department: string }
