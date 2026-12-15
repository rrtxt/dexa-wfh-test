import {z} from 'zod'

export const ROLES = ['EMPLOYEE', 'ADMIN'] as const
export type Role = (typeof ROLES)[number]

export interface AuthUser {
  id: number;
  employeeId: number | null;
  email: string;
  role: Role;
  mustChangePassword: boolean;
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
  mustChangePassword?: boolean;
}

export interface UpdateCredentials {
  email?: string;
  isActive?: boolean;
}

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(8).max(100),
}).refine((v) => v.newPassword !== v.currentPassword, {
  message: 'New password must be different from the current password',
  path: ['newPassword'],
})
export type ChangePassword = z.infer<typeof changePasswordSchema>

export interface ChangePasswordPayload extends ChangePassword {
  userId: number;
}
