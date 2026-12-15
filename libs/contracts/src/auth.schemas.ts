import {z} from 'zod'

export const ROLES = ['EMPLOYEE', 'ADMIN'] as const
export type Role = (typeof ROLES)[number]

export const authUserSchema = z.object({
  id: z.number().int(),
  employeeId: z.number().int().nullable().meta({ description: 'null for an admin account that is not an employee' }),
  email: z.string().meta({ format: 'email' }),
  role: z.enum(ROLES),
  mustChangePassword: z.boolean().meta({ description: 'true until the user replaces the password HR gave them' }),
}).meta({ id: 'AuthUser' })
export type AuthUser = z.infer<typeof authUserSchema>

export const loginResponseSchema = z.object({
  accessToken: z.string().meta({ description: 'JWT, sent as `Authorization: Bearer <token>`' }),
  expiresIn: z.number().int().meta({ description: 'Seconds until the token expires', example: 28800 }),
  user: authUserSchema,
}).meta({ id: 'LoginResponse' })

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
