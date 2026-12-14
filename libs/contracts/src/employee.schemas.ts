import {z} from 'zod'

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
