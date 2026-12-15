import { z } from 'zod'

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

export interface EmployeeDto {
  id: number;
  nip: string;
  fullname: string;
  email: string;
  phone: string | null;
  position: string;
  department: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export const listEmployeeSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
})
export type ListEmployeeQuery = z.infer<typeof listEmployeeSchema>;

export const updateEmployeeSchema = createEmployeeSchema.extend({ isActive: z.boolean() }).partial().refine((v) => Object.keys(v).length > 0, 'Nothing to update')
export type UpdateEmployee = z.infer<typeof updateEmployeeSchema>
