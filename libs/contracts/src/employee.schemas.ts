import { z } from 'zod'
import { dateTimeString, pageOf } from './common.schemas.js'

export const createEmployeeSchema = z.object({
  nip: z.string().trim().min(1).max(12),
  fullname: z.string().trim().min(1).max(100),
  email: z.email().max(100),
  phone: z.string().trim().max(20).optional(),
  position: z.string().trim().min(1).max(100),
  department: z.string().trim().min(1).max(100),
})
export type CreateEmployee
  = z.infer<typeof createEmployeeSchema>;

export const createEmployeeWithAccountSchema = createEmployeeSchema.extend({
  password: z.string().min(8).max(100).optional(),
})
export type CreateEmployeeWithAccount = z.infer<typeof createEmployeeWithAccountSchema>;

export const employeeSchema = z.object({
  id: z.number().int(),
  nip: z.string(),
  fullname: z.string(),
  email: z.string().meta({ format: 'email' }),
  phone: z.string().nullable(),
  position: z.string(),
  department: z.string(),
  isActive: z.boolean(),
  createdAt: dateTimeString,
  updatedAt: dateTimeString,
}).meta({ id: 'Employee' })
export type EmployeeDto = z.infer<typeof employeeSchema>

export const employeePageSchema = pageOf(employeeSchema, 'EmployeePage')

export const createdEmployeeSchema = z.object({
  employee: employeeSchema,
  credentials: z.object({
    email: z.string().meta({ format: 'email' }),
    password: z.string(),
  }).meta({
    id: 'Credentials',
    description: 'Initial login for the employee. Returned only once; the account must change it after the first login.',
  }),
}).meta({ id: 'CreatedEmployee' })

export const listEmployeeSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
})
export type ListEmployeeQuery = z.infer<typeof listEmployeeSchema>;

export const updateEmployeeSchema = createEmployeeSchema.extend({ isActive: z.boolean() }).partial().refine((v) => Object.keys(v).length > 0, 'Nothing to update')
export type UpdateEmployee = z.infer<typeof updateEmployeeSchema>
