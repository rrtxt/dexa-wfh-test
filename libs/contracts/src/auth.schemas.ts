import {z} from 'zod'

export const ROLES = ['EMPLOYEE', 'ADMIN'] as const
export type Role = (typeof ROLES)[number]

export interface AuthUser {
  id: number;
  employeeId: number | null;
  email: string;
  role: Role;
}

export const loginScheme = z.object({
  email: z.email(),
  password: z.string().min(1).max(200)
})
export type LoginInput = z.infer<typeof loginScheme>

export interface CreateCredentials {
  employeeId: number | null;
  email: string;
  password: string;
  role: Role;
}
